// Workflow rules, criteria: whether a rule's formula, or its criteria items with their filter logic, hold for a record's fields (cases workflow/002, 004, 008-011).

import type { SaveHost } from '../../save-host.ts';
import { NotImplementedError, dayNumber, findField, parseFilterLogic, temporalOf, type FieldDescribe, type SObjectDescribe, type Value, type WorkflowRule } from '@napex/apex-model';
import { evaluate, fieldsSource } from '../../../formulas/index.ts';
import type { StoredFields } from '../../../records/index.ts';

export interface Subject {
  fields: StoredFields;
  isNew: boolean;
  prior?: StoredFields;
}

const TEXT = new Set(['string', 'textarea', 'picklist', 'email', 'phone', 'url', 'id', 'reference', 'combobox']);
const NUMBER = new Set(['int', 'double', 'currency', 'percent', 'long']);

const gap = (host: SaveHost, what: string): never => {
  throw new NotImplementedError(`workflow rules: ${what}`, host.loc);
};

function textOf(host: SaveHost, v: Value): string | null {
  return v === null ? null : host.textOf(v).toLowerCase();
}

function numberOf(host: SaveHost, v: Value): number | null {
  return v === null ? null : Number(host.textOf(v));
}

function textHolds(host: SaveHost, operation: string, value: Value, want: string): boolean {
  const have = textOf(host, value);
  const w = want.toLowerCase();
  switch (operation) {
    case 'equals':
      return have === w;
    case 'notEqual':
      return have !== w;
    case 'contains':
      return have !== null && have.includes(w);
    case 'notContain':
      return have === null || !have.includes(w);
    case 'startsWith':
      return have !== null && have.startsWith(w);
    default:
      return gap(host, `the operation ${operation} on a text field`);
  }
}

function numberHolds(host: SaveHost, operation: string, value: Value, want: string): boolean {
  const have = numberOf(host, value);
  const w = Number(want);
  switch (operation) {
    case 'equals':
      return have === w;
    case 'notEqual':
      return have !== w;
    case 'lessThan':
      return (have ?? 0) < w;
    case 'lessOrEqual':
      return (have ?? 0) <= w;
    case 'greaterThan':
      return (have ?? 0) > w;
    case 'greaterOrEqual':
      return (have ?? 0) >= w;
    default:
      return gap(host, `the operation ${operation} on a number field`);
  }
}

function checkboxHolds(host: SaveHost, operation: string, value: Value, want: string): boolean {
  const have = value?.t === 'Boolean' && value.v;
  if (operation === 'equals') return have === (want === 'true');
  if (operation === 'notEqual') return have !== (want === 'true');
  return gap(host, `the operation ${operation} on a checkbox`);
}

function multiHolds(host: SaveHost, operation: string, value: Value, want: string): boolean {
  const have = (textOf(host, value) ?? '').split(';').filter(Boolean);
  const any = want.toLowerCase().split(',').some((w) => have.includes(w.trim()));
  if (operation === 'includes') return any;
  if (operation === 'excludes') return !any;
  return gap(host, `the operation ${operation} on a multi-select picklist`);
}

function dateHolds(host: SaveHost, operation: string, value: Value, want: string): boolean {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(want);
  if (!m) return gap(host, `the criteria date ${want}`);
  const days = dayNumber(Number(m[3]), Number(m[1]), Number(m[2]));
  const have = value === null ? null : (temporalOf(value)?.key ?? null);
  if (operation === 'equals') return have === days;
  if (operation === 'lessThan') return have === null || have < days;
  if (operation === 'greaterOrEqual') return have !== null && have >= days;
  return gap(host, `the operation ${operation} on a date field`);
}

function itemHolds(host: SaveHost, d: SObjectDescribe, item: NonNullable<WorkflowRule['items']>[number], fields: StoredFields): boolean {
  const path = item.field.slice(item.field.indexOf('.') + 1);
  const field: FieldDescribe | undefined = path.includes('.') ? undefined : findField(d, path);
  if (!field) return gap(host, `the criteria field ${item.field}, which is not a field of ${d.name}`);
  const value = fields.get(field.name.toLowerCase())?.value ?? null;
  if (TEXT.has(field.type)) return textHolds(host, item.operation, value, item.value);
  if (NUMBER.has(field.type)) return numberHolds(host, item.operation, value, item.value);
  if (field.type === 'boolean') return checkboxHolds(host, item.operation, value, item.value);
  if (field.type === 'multipicklist') return multiHolds(host, item.operation, value, item.value);
  if (field.type === 'date') return dateHolds(host, item.operation, value, item.value);
  return gap(host, `a criteria item on a ${field.type} field`);
}

function filterHolds(host: SaveHost, logic: string, results: boolean[]): boolean {
  const parsed = parseFilterLogic(logic, results.length) ?? gap(host, `the filter logic ${logic}`);
  return parsed<boolean>({ item: (i) => results[i]!, not: (a) => !a, and: (a, b) => a && b, or: (a, b) => a || b });
}

export function meets(host: SaveHost, d: SObjectDescribe, rule: WorkflowRule, subject: Subject): boolean {
  if (rule.formula !== undefined) {
    const formula = { name: 'WorkflowRule', type: 'boolean', formula: rule.formula };
    const prior = subject.prior ? fieldsSource(host.formulas, d, subject.prior) : undefined;
    const result = evaluate(host.formulas, fieldsSource(host.formulas, d, subject.fields), formula, 0, { isNew: subject.isNew, prior, what: `workflow rule ${rule.name}` });
    return result?.t === 'Boolean' && result.v;
  }
  if (!rule.items?.length) return gap(host, `${rule.name}, which has no criteria`);
  const results = rule.items.map((item) => itemHolds(host, d, item, subject.fields));
  return rule.filter ? filterHolds(host, rule.filter, results) : results.every(Boolean);
}
