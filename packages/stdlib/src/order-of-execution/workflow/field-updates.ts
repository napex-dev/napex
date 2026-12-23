// Workflow rules, field updates: the value an update puts in its field, by operation: literal, formula, null, next or previous picklist value (cases workflow/001, 002, 003).

import { Decimal, NotImplementedError, boolean, decimal, findField, string, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value, type WorkflowFieldUpdate } from '@napex/plugin-api';
import { evaluate, fieldsSource } from '../../formula-eval.ts';
import { rowsNamed } from '../../org-store.ts';
import type { StoredFields } from '../stored-row.ts';

const TEXT = new Set(['string', 'textarea', 'picklist', 'email', 'phone', 'url']);
const NUMBER = new Set(['int', 'double', 'currency', 'percent']);

const unrecorded = (ctx: NativeContext, what: string): never => {
  throw new NotImplementedError(`workflow field updates: ${what}`, ctx.loc);
};

/** The field an update sets. */
export function fieldOf(ctx: NativeContext, d: SObjectDescribe, update: WorkflowFieldUpdate): FieldDescribe {
  return findField(d, update.field) ?? unrecorded(ctx, `${update.name}, whose field ${update.field} is not a field of ${d.name}`);
}

/** A literal as the field holds it. A checkbox literal is `1` or `0`: the text `true` changes nothing in the org (case workflow/005). */
function literal(ctx: NativeContext, update: WorkflowFieldUpdate, field: FieldDescribe): Value {
  const text = update.literal ?? '';
  if (TEXT.has(field.type)) return string(text);
  if (NUMBER.has(field.type) && /^-?\d+(\.\d+)?$/.test(text)) return decimal(Decimal.parse(text));
  if (field.type === 'boolean' && (text === '1' || text === '0')) return boolean(text === '1');
  return unrecorded(ctx, `${update.name}, a literal ${JSON.stringify(text)} for a ${field.type} field`);
}

/** The entry that follows or precedes the current one in the picklist; a value at the end stays, and a blank field gets the first for the next value (case workflow/003). */
function neighbour(ctx: NativeContext, update: WorkflowFieldUpdate, field: FieldDescribe, current: Value, step: 1 | -1): Value {
  const entries = field.picklist ?? unrecorded(ctx, `${update.name}, on a field that has no picklist values`);
  if (current === null) return step === 1 ? string(entries[0]!.value) : null;
  const at = entries.findIndex((e) => e.value.toLowerCase() === ctx.toString(current).toLowerCase());
  if (at < 0) return unrecorded(ctx, `${update.name}, from the value ${ctx.toString(current)}, which the picklist does not list`);
  return string(entries[Math.min(entries.length - 1, Math.max(0, at + step))]!.value);
}

/** A lookup update that names a queue: the Id of the queue of that developer name (case workflow/012). A user or a record type is not built: a user's name is the org's own. */
function lookup(ctx: NativeContext, update: WorkflowFieldUpdate): Value {
  if (update.lookup?.type !== 'Queue') return unrecorded(ctx, `${update.name}, a lookup of the kind ${update.lookup?.type}`);
  const queue = rowsNamed(ctx, 'Group').find((g) => g.fields.get('type')?.value?.t === 'String' && g.fields.get('type')?.value?.v === 'Queue' && g.fields.get('developername')?.value?.t === 'String' && g.fields.get('developername')?.value?.v === update.lookup!.value);
  return queue ? string(queue.id) : unrecorded(ctx, `${update.name}, whose queue ${update.lookup.value} the source does not hold`);
}

/** The value the update gives the field for a record with these fields. */
export function updateValue(ctx: NativeContext, d: SObjectDescribe, update: WorkflowFieldUpdate, fields: StoredFields, isNew: boolean): Value {
  const field = fieldOf(ctx, d, update);
  const current = fields.get(field.name.toLowerCase())?.value ?? null;
  switch (update.operation) {
    case 'Literal':
      return literal(ctx, update, field);
    case 'Null':
      return null;
    case 'Formula':
      return evaluate(ctx, fieldsSource(ctx, d, fields), { ...field, formula: update.formula }, 0, { isNew, what: `workflow field update ${update.name}` });
    case 'LookupValue':
      return lookup(ctx, update);
    case 'NextValue':
      return neighbour(ctx, update, field, current, 1);
    case 'PreviousValue':
      return neighbour(ctx, update, field, current, -1);
    default:
      return unrecorded(ctx, `${update.name}, the operation ${update.operation}`);
  }
}
