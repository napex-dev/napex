// Workflow rules, criteria: whether a rule's formula, or its criteria items with their filter logic, hold for a record's fields (cases workflow/002, 004, 008-011).

import { NotImplementedError, dayNumber, findField, parseFilterLogic, temporalOf, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value, type WorkflowRule } from '@napex/plugin-api';
import { evaluate, fieldsSource } from '../../formula-eval.ts';
import type { StoredFields } from '../stored-row.ts';

/** A record the criteria are tested on: its fields, and the saved version a formula's ISCHANGED and PRIORVALUE read. */
export interface Subject {
  fields: StoredFields;
  isNew: boolean;
  prior?: StoredFields;
}

const TEXT = new Set(['string', 'textarea', 'picklist', 'email', 'phone', 'url', 'id', 'reference', 'combobox']);
const NUMBER = new Set(['int', 'double', 'currency', 'percent', 'long']);

const unrecorded = (ctx: NativeContext, what: string): never => {
  throw new NotImplementedError(`workflow rules: ${what}`, ctx.loc);
};

function textOf(ctx: NativeContext, v: Value): string | null {
  return v === null ? null : ctx.toString(v).toLowerCase();
}

function numberOf(ctx: NativeContext, v: Value): number | null {
  return v === null ? null : Number(ctx.toString(v));
}

/** A text test: the comparison ignores case (case workflow/008), and a blank holds none of them, except the negative tests. */
function textHolds(ctx: NativeContext, operation: string, value: Value, want: string): boolean {
  const have = textOf(ctx, value);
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
      return unrecorded(ctx, `the operation ${operation} on a text field`);
  }
}

/** A number test: a blank number is 0 for the order tests and equals nothing (case workflow/008). */
function numberHolds(ctx: NativeContext, operation: string, value: Value, want: string): boolean {
  const have = numberOf(ctx, value);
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
      return unrecorded(ctx, `the operation ${operation} on a number field`);
  }
}

function checkboxHolds(ctx: NativeContext, operation: string, value: Value, want: string): boolean {
  const have = value?.t === 'Boolean' && value.v;
  if (operation === 'equals') return have === (want === 'true');
  if (operation === 'notEqual') return have !== (want === 'true');
  return unrecorded(ctx, `the operation ${operation} on a checkbox`);
}

/** A multi-select test: `includes A,B` holds when any of the listed values is selected, `excludes` when none is; a blank selects none (case workflow/009). */
function multiHolds(ctx: NativeContext, operation: string, value: Value, want: string): boolean {
  const have = (textOf(ctx, value) ?? '').split(';').filter(Boolean);
  const any = want.toLowerCase().split(',').some((w) => have.includes(w.trim()));
  if (operation === 'includes') return any;
  if (operation === 'excludes') return !any;
  return unrecorded(ctx, `the operation ${operation} on a multi-select picklist`);
}

/** A date test against `M/D/YYYY`: a blank date is before every date (case workflow/010). The other operations are not recorded. */
function dateHolds(ctx: NativeContext, operation: string, value: Value, want: string): boolean {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(want);
  if (!m) return unrecorded(ctx, `the criteria date ${want}`);
  const days = dayNumber(Number(m[3]), Number(m[1]), Number(m[2]));
  const have = value === null ? null : (temporalOf(value)?.key ?? null);
  if (operation === 'equals') return have === days;
  if (operation === 'lessThan') return have === null || have < days;
  if (operation === 'greaterOrEqual') return have !== null && have >= days;
  return unrecorded(ctx, `the operation ${operation} on a date field`);
}

function itemHolds(ctx: NativeContext, d: SObjectDescribe, item: NonNullable<WorkflowRule['items']>[number], fields: StoredFields): boolean {
  const path = item.field.slice(item.field.indexOf('.') + 1);
  const field: FieldDescribe | undefined = path.includes('.') ? undefined : findField(d, path);
  if (!field) return unrecorded(ctx, `the criteria field ${item.field}, which is not a field of ${d.name}`);
  const value = fields.get(field.name.toLowerCase())?.value ?? null;
  if (TEXT.has(field.type)) return textHolds(ctx, item.operation, value, item.value);
  if (NUMBER.has(field.type)) return numberHolds(ctx, item.operation, value, item.value);
  if (field.type === 'boolean') return checkboxHolds(ctx, item.operation, value, item.value);
  if (field.type === 'multipicklist') return multiHolds(ctx, item.operation, value, item.value);
  if (field.type === 'date') return dateHolds(ctx, item.operation, value, item.value);
  return unrecorded(ctx, `a criteria item on a ${field.type} field`);
}

/** The filter logic `1 AND (2 OR 3)` over the results of the numbered items. */
function filterHolds(ctx: NativeContext, logic: string, results: boolean[]): boolean {
  const parsed = parseFilterLogic(logic, results.length) ?? unrecorded(ctx, `the filter logic ${logic}`);
  return parsed<boolean>({ item: (i) => results[i]!, not: (a) => !a, and: (a, b) => a && b, or: (a, b) => a || b });
}

/** Whether the rule's criteria hold for the record. */
export function meets(ctx: NativeContext, d: SObjectDescribe, rule: WorkflowRule, subject: Subject): boolean {
  if (rule.formula !== undefined) {
    const formula = { name: 'WorkflowRule', type: 'boolean', formula: rule.formula };
    const prior = subject.prior ? fieldsSource(ctx, d, subject.prior) : undefined;
    const result = evaluate(ctx, fieldsSource(ctx, d, subject.fields), formula, 0, { isNew: subject.isNew, prior, what: `workflow rule ${rule.name}` });
    return result?.t === 'Boolean' && result.v;
  }
  if (!rule.items?.length) return unrecorded(ctx, `${rule.name}, which has no criteria`);
  const results = rule.items.map((item) => itemHolds(ctx, d, item, subject.fields));
  return rule.filter ? filterHolds(ctx, rule.filter, results) : results.every(Boolean);
}
