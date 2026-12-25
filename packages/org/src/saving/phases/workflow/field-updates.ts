// Workflow rules, field updates: the value an update puts in its field, by operation: literal, formula, null, next or previous picklist value (cases workflow/001, 002, 003).

import type { SaveHost } from '../../save-host.ts';
import { Decimal, NotImplementedError, boolean, decimal, findField, string, type FieldDescribe, type SObjectDescribe, type Value, type WorkflowFieldUpdate } from '@napex/apex-model';
import { evaluate, fieldsSource } from '../../../formulas/index.ts';
import { rowsNamed } from '../../../records/index.ts';
import type { StoredFields } from '../../../records/index.ts';

const TEXT = new Set(['string', 'textarea', 'picklist', 'email', 'phone', 'url']);
const NUMBER = new Set(['int', 'double', 'currency', 'percent']);

const gap = (host: SaveHost, what: string): never => {
  throw new NotImplementedError(`workflow field updates: ${what}`, host.loc);
};

export function fieldOf(host: SaveHost, d: SObjectDescribe, update: WorkflowFieldUpdate): FieldDescribe {
  return findField(d, update.field) ?? gap(host, `${update.name}, whose field ${update.field} is not a field of ${d.name}`);
}

function literal(host: SaveHost, update: WorkflowFieldUpdate, field: FieldDescribe): Value {
  const text = update.literal ?? '';
  if (TEXT.has(field.type)) return string(text);
  if (NUMBER.has(field.type) && /^-?\d+(\.\d+)?$/.test(text)) return decimal(Decimal.parse(text));
  if (field.type === 'boolean' && (text === '1' || text === '0')) return boolean(text === '1');
  return gap(host, `${update.name}, a literal ${JSON.stringify(text)} for a ${field.type} field`);
}

function neighbour(host: SaveHost, update: WorkflowFieldUpdate, field: FieldDescribe, current: Value, step: 1 | -1): Value {
  const entries = field.picklist ?? gap(host, `${update.name}, on a field that has no picklist values`);
  if (current === null) return step === 1 ? string(entries[0]!.value) : null;
  const at = entries.findIndex((e) => e.value.toLowerCase() === host.textOf(current).toLowerCase());
  if (at < 0) return gap(host, `${update.name}, from the value ${host.textOf(current)}, which the picklist does not list`);
  return string(entries[Math.min(entries.length - 1, Math.max(0, at + step))]!.value);
}

function lookup(host: SaveHost, update: WorkflowFieldUpdate): Value {
  if (update.lookup?.type !== 'Queue') return gap(host, `${update.name}, a lookup of the kind ${update.lookup?.type}`);
  const queue = rowsNamed(host.run, 'Group').find((g) => g.fields.get('type')?.value?.t === 'String' && g.fields.get('type')?.value?.v === 'Queue' && g.fields.get('developername')?.value?.t === 'String' && g.fields.get('developername')?.value?.v === update.lookup!.value);
  return queue ? string(queue.id) : gap(host, `${update.name}, whose queue ${update.lookup.value} the source does not hold`);
}

export function updateValue(host: SaveHost, d: SObjectDescribe, update: WorkflowFieldUpdate, fields: StoredFields, isNew: boolean): Value {
  const field = fieldOf(host, d, update);
  const current = fields.get(field.name.toLowerCase())?.value ?? null;
  switch (update.operation) {
    case 'Literal':
      return literal(host, update, field);
    case 'Null':
      return null;
    case 'Formula':
      return evaluate(host.formulas, fieldsSource(host.formulas, d, fields), { ...field, formula: update.formula }, 0, { isNew, what: `workflow field update ${update.name}` });
    case 'LookupValue':
      return lookup(host, update);
    case 'NextValue':
      return neighbour(host, update, field, current, 1);
    case 'PreviousValue':
      return neighbour(host, update, field, current, -1);
    default:
      return gap(host, `${update.name}, the operation ${update.operation}`);
  }
}
