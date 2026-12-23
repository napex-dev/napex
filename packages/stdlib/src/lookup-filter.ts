// Lookup filters: a save whose lookup names a record that does not meet the field's filter is refused (cases dml/480, 541-544).

import { NotImplementedError, findField, parseFilterLogic, type FieldDescribe, type LookupFilterItem, type NativeContext, type SObjectDescribe, type SObjectState } from '@napex/plugin-api';
import { fieldValue, fieldsSource } from './formula-eval.ts';
import { orgStore } from './org-store.ts';
import { runningUserId } from './userinfo.ts';
import type { RowError } from './order-of-execution/index.ts';

const REFUSED = 'Value does not exist or does not match filter criteria.';

/** A record an item's path starts from: its describe and its fields. */
interface Row {
  describe: SObjectDescribe;
  fields: SObjectState['fields'];
}

/** The records an item's paths start from. */
interface Roots {
  source: Row;
  target: Row;
  user: () => Row | undefined;
}

/** What a path holds, and the field it ends at. Null when the field or a lookup on the way is empty. */
interface Held {
  field: FieldDescribe;
  text: string | null;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The field types whose text a filter compares as it stands; dates and numbers are not recorded. */
const TEXT = new Set(['string', 'textarea', 'picklist', 'combobox', 'email', 'phone', 'url', 'id', 'reference', 'boolean']);

function related(ctx: NativeContext, id: string): Row | undefined {
  const record = orgStore(ctx).records.get(id);
  return record && !record.deleted ? { describe: record.describe, fields: record.fields } : undefined;
}

/** A record type Id of an org, which the project's source does not say: a path through one cannot be read. */
const isRecordTypeId = (id: string) => ID.test(id) && id.startsWith('012');

/** The value of `Object.Field`, `Object.Relationship__r.Field`, `$Source.Field` or `$User.Field`; undefined where it cannot be known. */
function heldAt(ctx: NativeContext, path: string, roots: Roots): Held | undefined {
  const unsupported = () => new NotImplementedError(`a lookup filter on ${path}`, ctx.loc);
  const [from, ...steps] = path.split('.');
  const isSource = same(from!, '$Source');
  const isUser = same(from!, '$User');
  // The org refuses to deploy a $Source path through a relationship.
  if (!steps.length || (from!.startsWith('$') && !isSource && !isUser) || (isSource && steps.length > 1)) throw unsupported();
  let row = isSource ? roots.source : isUser ? roots.user() : roots.target;
  let describe = row?.describe ?? roots.target.describe;
  for (const [i, step] of steps.entries()) {
    const last = i === steps.length - 1;
    const field = last ? findField(describe, step) : describe.fields.find((f) => f.type === 'reference' && same(f.relationshipName ?? '', step));
    if (!field || (last && !TEXT.has(field.type))) throw unsupported();
    const value = row ? fieldValue(ctx, fieldsSource(ctx, row.describe, row.fields), field, 0) : null;
    const text = value === null ? null : ctx.toString(value);
    if (last) return { field, text };
    const next = text === null ? undefined : related(ctx, text);
    if (!next && text !== null && isRecordTypeId(text)) return undefined;
    const target = next?.describe ?? ctx.sobject(field.referenceTo?.[0] ?? '');
    if (!target) throw unsupported();
    row = next;
    describe = target;
  }
  throw unsupported();
}

/** A record Id, at any of its two lengths. */
const ID = /^[a-zA-Z0-9]{15}([a-zA-Z0-9]{3})?$/;

/** What `equals` and `notEqual` mean by a value written for a picklist: the value of the entry labelled so, else the value written (case dml/544). */
function named(field: FieldDescribe, written: string): string {
  return field.picklist?.find((p) => p.label === written)?.value ?? written;
}

/** The text an item compares; a record type the filter names by name is compared with the name of the record type held. Undefined where it cannot be known. */
function comparable(ctx: NativeContext, held: Held, wanted: readonly string[]): string | null | undefined {
  const { field, text } = held;
  if (text === null) return null;
  if (!same(field.name, 'RecordTypeId') || wanted.every(isRecordTypeId)) return text;
  const name = related(ctx, text)?.fields.get('name')?.value;
  return name ? ctx.toString(name) : undefined;
}

/**
 * Whether one item holds. Text is compared in the case written, a checkbox in any, Ids by their first 15 characters, and empty equals empty.
 * A comma separates the values of an item, any of which may match; `startsWith` of an empty value is true of anything. An item whose value
 * cannot be known holds: the save went through in the org whose record type Ids the code writes.
 */
function holds(ctx: NativeContext, item: LookupFilterItem, roots: Roots): boolean {
  const held = heldAt(ctx, item.field, roots);
  const other = item.valueField ? heldAt(ctx, item.valueField, roots) : undefined;
  if (!held || (item.valueField && !other)) return true;
  const picklist = held.field.type === 'picklist' || held.field.type === 'combobox';
  if (picklist && other) throw new NotImplementedError('a lookup filter that compares a picklist with a field', ctx.loc);
  const written = other ? [other.text ?? ''] : (item.value ?? '').split(',');
  const wanted = picklist && (item.operation === 'equals' || item.operation === 'notEqual') ? written.map((w) => named(held.field, w)) : written;
  const found = comparable(ctx, held, wanted);
  if (found === undefined) return true;
  const isId = held.field.type === 'id' || held.field.type === 'reference';
  const norm = (value: string) => (held.field.type === 'boolean' ? value.toLowerCase() : isId ? value.slice(0, 15) : value);
  const actual = norm(found ?? '');
  const values = wanted.map(norm);
  switch (item.operation) {
    case 'equals':
      return values.includes(actual);
    case 'notEqual':
      return !values.includes(actual);
    case 'contains':
    case 'notContain':
      if (other) break;
      return values.some((v) => actual.includes(v)) === (item.operation === 'contains');
    case 'startsWith':
      if (!other) break;
      return actual.startsWith(values[0]!);
  }
  throw new NotImplementedError(`a lookup filter that ${item.operation} ${item.valueField ? 'a field' : 'a value'}`, ctx.loc);
}

function met(ctx: NativeContext, field: FieldDescribe, id: string, source: Row, user: Roots['user']): boolean {
  const target = related(ctx, id);
  if (!target) return true;
  const { items, logic } = field.lookupFilter!;
  const results = items.map((item) => holds(ctx, item, { source, target, user }));
  if (!logic) return results.every(Boolean);
  const parsed = parseFilterLogic(logic, items.length);
  if (!parsed) throw new NotImplementedError(`the lookup filter logic ${logic}`, ctx.loc);
  return parsed<boolean>({ item: (i) => results[i]!, not: (a) => !a, and: (a, b) => a && b, or: (a, b) => a || b });
}

/** An Id no record has: what a new row's `$Source.Id` is to its filters, which the org checks with the Id the row will have. */
const NEW_ID = '000000000000new';

/** A refusal for each lookup whose filter the record it names does not meet, in the order of the field names. */
export function lookupFilterRefusals(ctx: NativeContext, s: SObjectState): RowError[] {
  const filtered = s.describe.fields.filter((f) => f.lookupFilter);
  if (!filtered.length) return [];
  const idField = findField(s.describe, 'Id')!;
  const fields = s.fields.get('id')?.value ? s.fields : new Map(s.fields).set('id', { name: idField.name, value: { t: 'String' as const, v: NEW_ID } });
  const source: Row = { describe: s.describe, fields };
  const user = () => related(ctx, runningUserId(ctx));
  const refused = filtered.filter((f) => {
    const id = fields.get(f.name.toLowerCase())?.value;
    return id?.t === 'String' && !met(ctx, f, id.v, source, user);
  });
  return refused
    .sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1))
    .map((f): RowError => ({ code: 'FIELD_FILTER_VALIDATION_EXCEPTION', message: f.lookupFilter!.message ?? REFUSED, fields: [f.name] }));
}
