// Lookup filters: a save whose lookup names a record that does not meet the field's filter is refused (cases dml/480, 541-544). An item that cannot be evaluated raises a Gap.

import type { CheckedOrg } from './checked.ts';
import { NotImplementedError, findField, idFromText, parseFilterLogic, type FieldDescribe, type LookupFilterItem, type SObjectDescribe, type SObjectState } from '@napex/apex-model';
import type { RowError } from '../order-of-execution/types.ts';

const REFUSED = 'Value does not exist or does not match filter criteria.';

interface Row {
  describe: SObjectDescribe;
  fields: SObjectState['fields'];
}

interface Roots {
  source: Row;
  target: Row;
  user: () => Row | undefined;
}

interface Held {
  field: FieldDescribe;
  text: string | null;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const TEXT = new Set(['string', 'textarea', 'picklist', 'combobox', 'email', 'phone', 'url', 'id', 'reference', 'boolean']);

function related(org: CheckedOrg, id: string): Row | undefined {
  const record = org.records.get(id);
  return record && !record.deleted ? { describe: record.describe, fields: record.fields } : undefined;
}

const isRecordTypeId = (id: string) => ID.test(id) && id.startsWith('012');

const foreignRecordType = (org: CheckedOrg, path: string) => new NotImplementedError(`a lookup filter on ${path} with a record type Id of another org`, org.loc);

function heldAt(org: CheckedOrg, path: string, roots: Roots): Held {
  const unsupported = () => new NotImplementedError(`a lookup filter on ${path}`, org.loc);
  const [from, ...steps] = path.split('.');
  const isSource = same(from!, '$Source');
  const isUser = same(from!, '$User');
  if (!steps.length || (from!.startsWith('$') && !isSource && !isUser) || (isSource && steps.length > 1)) throw unsupported();
  let row = isSource ? roots.source : isUser ? roots.user() : roots.target;
  let describe = row?.describe ?? roots.target.describe;
  for (const [i, step] of steps.entries()) {
    const last = i === steps.length - 1;
    const field = last ? findField(describe, step) : describe.fields.find((f) => f.type === 'reference' && same(f.relationshipName ?? '', step));
    if (!field || (last && !TEXT.has(field.type))) throw unsupported();
    const value = row ? org.read(row.describe, row.fields, field) : null;
    const text = value === null ? null : org.textOf(value);
    if (last) return { field, text };
    const next = text === null ? undefined : related(org, text);
    if (!next && text !== null && isRecordTypeId(text)) throw foreignRecordType(org, path);
    const target = next?.describe ?? org.sobject(field.referenceTo?.[0] ?? '');
    if (!target) throw unsupported();
    row = next;
    describe = target;
  }
  throw unsupported();
}

const ID = /^[a-zA-Z0-9]{15}([a-zA-Z0-9]{3})?$/;

function named(field: FieldDescribe, written: string): string {
  return field.picklist?.find((p) => p.label === written)?.value ?? written;
}

const knowsRecordType = (org: CheckedOrg, id: string) => !!related(org, id.length === 15 ? idFromText(id) : id);

function comparable(org: CheckedOrg, path: string, held: Held, wanted: readonly string[]): string | null {
  const { field, text } = held;
  if (text === null || !same(field.name, 'RecordTypeId')) return text;
  if (wanted.every(isRecordTypeId)) {
    const named = wanted.some((w) => w.slice(0, 15) === text.slice(0, 15));
    if (!named && !wanted.every((w) => knowsRecordType(org, w))) throw foreignRecordType(org, path);
    return text;
  }
  const name = related(org, text)?.fields.get('name')?.value;
  if (!name) throw foreignRecordType(org, path);
  return org.textOf(name);
}

function holds(org: CheckedOrg, item: LookupFilterItem, roots: Roots): boolean {
  const held = heldAt(org, item.field, roots);
  const other = item.valueField ? heldAt(org, item.valueField, roots) : undefined;
  const picklist = held.field.type === 'picklist' || held.field.type === 'combobox';
  if (picklist && other) throw new NotImplementedError('a lookup filter that compares a picklist with a field', org.loc);
  const written = other ? [other.text ?? ''] : (item.value ?? '').split(',');
  const wanted = picklist && (item.operation === 'equals' || item.operation === 'notEqual') ? written.map((w) => named(held.field, w)) : written;
  const found = comparable(org, item.field, held, wanted);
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
  throw new NotImplementedError(`a lookup filter that ${item.operation} ${item.valueField ? 'a field' : 'a value'}`, org.loc);
}

function met(org: CheckedOrg, field: FieldDescribe, id: string, source: Row, user: Roots['user']): boolean {
  const target = related(org, id);
  if (!target) return true;
  const { items, logic } = field.lookupFilter!;
  const results = items.map((item) => holds(org, item, { source, target, user }));
  if (!logic) return results.every(Boolean);
  const parsed = parseFilterLogic(logic, items.length);
  if (!parsed) throw new NotImplementedError(`the lookup filter logic ${logic}`, org.loc);
  return parsed<boolean>({ item: (i) => results[i]!, not: (a) => !a, and: (a, b) => a && b, or: (a, b) => a || b });
}

const NEW_ID = '000000000000new';

export function lookupFilterRefusals(org: CheckedOrg, s: SObjectState): RowError[] {
  const filtered = s.describe.fields.filter((f) => f.lookupFilter);
  if (!filtered.length) return [];
  const idField = findField(s.describe, 'Id')!;
  const fields = s.fields.get('id')?.value ? s.fields : new Map(s.fields).set('id', { name: idField.name, value: { t: 'String' as const, v: NEW_ID } });
  const source: Row = { describe: s.describe, fields };
  const user = () => related(org, org.userId());
  const refused = filtered.filter((f) => {
    const id = fields.get(f.name.toLowerCase())?.value;
    return id?.t === 'String' && !met(org, f, id.v, source, user);
  });
  return refused
    .sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1))
    .map((f): RowError => ({ code: 'FIELD_FILTER_VALIDATION_EXCEPTION', message: f.lookupFilter!.message ?? REFUSED, fields: [f.name] }));
}
