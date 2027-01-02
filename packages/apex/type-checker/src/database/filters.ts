// Checker: the conditions of a WHERE or HAVING — which fields a query filters, the operators each type takes, and the values and bound variables it accepts (cases compile/300, 327, 328).

import type * as A from '@napex/apex-parser';
import { dateFunctionOf, type FieldDescribe, type QueryOp } from '@napex/apex-model';
import { isNamed, type Named, type StaticType } from '../types/static-type.ts';
import type { Checker } from '../checker.ts';
import { declaredByUser } from '../types/narrowing.ts';
import { shownType } from '../types/conversions.ts';
import { columnOf, type Column } from './soql-columns.ts';
import { field as visibleField } from './soql.ts';

export interface Problem {
  message: string;
  col?: number;
}

export type ColumnClass = 'id' | 'string' | 'multipicklist' | 'decimal' | 'integer' | 'datetime' | 'date' | 'boolean' | 'time' | 'address' | 'unfilterable';

const LONG_TEXT = 255;

const CLASSES: Record<string, ColumnClass> = {
  id: 'id',
  reference: 'id',
  string: 'string',
  picklist: 'string',
  combobox: 'string',
  email: 'string',
  phone: 'string',
  url: 'string',
  textarea: 'string',
  multipicklist: 'multipicklist',
  double: 'decimal',
  currency: 'decimal',
  percent: 'decimal',
  int: 'integer',
  datetime: 'datetime',
  date: 'date',
  boolean: 'boolean',
  time: 'time',
  address: 'address',
  base64: 'unfilterable',
};

export function columnClass(f: FieldDescribe): ColumnClass | undefined {
  const type = f.type.toLowerCase();
  return type === 'textarea' && (f.length ?? 0) > LONG_TEXT ? 'unfilterable' : CLASSES[type];
}

const BIND_COLUMNS: Partial<Record<ColumnClass, [string, string[]]>> = {
  id: ['Id', ['Id', 'String']],
  string: ['String', ['Id', 'String']],
  multipicklist: ['String', ['Id', 'String']],
  decimal: ['Decimal', ['Integer', 'Long', 'Decimal', 'Double']],
  integer: ['Integer', ['Integer']],
  datetime: ['Datetime', ['Date', 'Datetime']],
  date: ['Date', ['Date']],
  boolean: ['Boolean', ['Boolean']],
  time: ['Time', ['Time']],
};

const LITERAL_TYPES: Partial<Record<ColumnClass, string>> = { decimal: 'double', integer: 'integer', datetime: 'dateTime', date: 'date', boolean: 'boolean', time: 'time' };

const RECORD_ID = /^([a-z0-9]{15}|[a-z0-9]{18})$/i;

const ORDERING = new Set(['<', '>', '<=', '>=']);

const WRITTEN = new Set<A.Expr['kind']>(['Literal', 'Cast', 'Binary', 'Unary', 'Dot']);

export function boundType(ck: Checker, expr: A.Expr): Named | undefined {
  const t = ck.types.get(expr);
  if (t?.kind !== 'named' || t.user?.decl.typeKind === 'enum') return undefined;
  return WRITTEN.has(expr.kind) || declaredByUser(ck, expr) ? t : undefined;
}

const listItem = (t: StaticType): StaticType | undefined => (t.kind === 'named' && !t.user && t.args.length === 1 && /^(system\.)?(list|set)$/i.test(t.name) ? t.args[0] : undefined);

export const isPicklistOperator = (op: QueryOp): boolean => op === 'includes' || op === 'excludes';

function operatorProblem(op: A.SoqlCondition & { kind: 'compare' }, column: ColumnClass): string | undefined {
  if (op.op === 'like') {
    if (column === 'id') return 'invalid operator on id field';
    return column === 'string' || column === 'multipicklist' ? undefined : 'like operator only valid on string field';
  }
  if (isPicklistOperator(op.op)) {
    if (column === 'id') return 'invalid operator on id field';
    if (column === 'boolean') return 'boolean fields can only use the = or != operator';
    return column === 'multipicklist' ? undefined : 'includes or excludes operator only valid on multipicklist field';
  }
  if (!ORDERING.has(op.op)) return undefined;
  if (column === 'boolean') return 'boolean fields can only use the = or != operator';
  return op.value.kind === 'literal' && op.value.literal.type === 'Null' ? 'invalid operator' : undefined;
}

const DATES = new Set(['date', 'datetime', 'lastNDays', 'period']);

function literalFits(column: ColumnClass, value: A.SoqlValue): boolean {
  if (value.kind === 'literal') {
    const type = value.literal.type;
    if (type === 'Null') return true;
    if (column === 'decimal') return type === 'Integer' || type === 'Long' || type === 'Decimal' || type === 'Double';
    if (column === 'integer') return type === 'Integer';
    if (column === 'boolean') return type === 'Boolean';
    return column === 'id' || column === 'string' || column === 'multipicklist' ? type === 'String' : false;
  }
  if (isTime(value)) return column === 'time';
  if (!DATES.has(value.kind)) return true;
  if (column === 'datetime') return value.kind !== 'date';
  return column === 'date' && value.kind !== 'datetime';
}

const isTime = (value: A.SoqlValue): boolean => value.kind === 'unsupported' && /\d\d:\d\d/.test(value.feature);

function literalProblem(subject: string, column: ColumnClass, value: A.SoqlValue): string | undefined {
  if (!(value.kind === 'literal' || DATES.has(value.kind) || isTime(value))) return undefined;
  if (!literalFits(column, value)) {
    const wanted = LITERAL_TYPES[column];
    return wanted ? `value of filter criterion for ${subject} must be of type ${wanted} and should not be enclosed in quotes` : `value of filter criterion for ${subject} must be of type string and should be enclosed in quotes`;
  }
  if (column !== 'id' || value.kind !== 'literal' || value.literal.type !== 'String') return undefined;
  const written = String(value.literal.value);
  return written && !RECORD_ID.test(written) ? `invalid ID field: ${written}` : undefined;
}

const boundName = (ck: Checker, t: Named): string => (isNamed(t, 'Double') ? 'Decimal' : shownType(ck, t).replace(/\bObject\b/g, 'APEX_OBJECT'));

function domainProblem({ object, field }: Column, record: string): string | undefined {
  if (field.type.toLowerCase() === 'id') return record.toLowerCase() === object.name.toLowerCase() ? undefined : `Invalid bind expression type of ${record} for Id field of SObject ${object.name}`;
  const targets = field.referenceTo ?? [];
  return !targets.length || targets.some((target) => target.toLowerCase() === record.toLowerCase()) ? undefined : `Invalid bind expression type of ${record} does not match domain of foreign key`;
}

function boundProblem(ck: Checker, column: Column, wanted: ColumnClass, expr: A.Expr, item: boolean): string | undefined {
  const expected = BIND_COLUMNS[wanted];
  let t: StaticType | undefined = boundType(ck, expr);
  if (!expected || !t || t.kind !== 'named') return undefined;
  const element = item ? undefined : listItem(t);
  if (element) t = element;
  if (t.kind !== 'named') return undefined;
  const [name, takes] = expected;
  if (!t.user && takes.some((type) => isNamed(t, type))) return undefined;
  if (wanted === 'id' && element && (t.sobject || isNamed(t, 'SObject'))) return t.sobject && !column.field.namePointing ? domainProblem(column, t.sobject.name) : undefined;
  return `Invalid bind expression type of ${boundName(ck, t)} for column of type ${name}`;
}

export function valueProblem(ck: Checker, column: Column, wanted: ColumnClass, c: Extract<A.SoqlCondition, { kind: 'compare' }>, subject = `field '${column.field.name}'`): Problem | undefined {
  const several = c.op === 'in' || c.op === 'not in';
  const picks = isPicklistOperator(c.op);
  if (c.value.kind === 'bind') {
    const t = boundType(ck, c.value.expr);
    if (several && t?.kind === 'named' && !listItem(t) && !isNamed(t, 'Iterable')) return { message: 'IN operator must be used with an iterable expression' };
    const message = boundProblem(ck, column, wanted, c.value.expr, picks);
    return message ? { message } : undefined;
  }
  const items = c.value.kind === 'list' ? c.value.items : [c.value];
  for (const item of items) {
    if (item.kind === 'bind') {
      const message = boundProblem(ck, column, wanted, item.expr, true);
      if (message) return { message };
      continue;
    }
    const message = picks && item.kind === 'literal' && item.literal.type === 'Null' ? 'invalid operator' : literalProblem(subject, wanted, item);
    if (message) return { message, col: c.col };
  }
  return undefined;
}

export function filterProblem(ck: Checker, column: Column, c: Extract<A.SoqlCondition, { kind: 'compare' }>): Problem | undefined {
  const wanted = columnClass(column.field);
  if (!wanted) return undefined;
  if (wanted === 'address') return { message: 'Address fields can only be filtered using Distance expressions', col: c.col };
  if (wanted === 'unfilterable') return { message: `field '${column.field.name}' can not be filtered in a query call`, col: c.col };
  const operator = operatorProblem(c, wanted);
  return operator ? { message: operator, col: c.col } : valueProblem(ck, column, wanted, c);
}

export function dateCallProblem(ck: Checker, d: Column['object'], c: Extract<A.SoqlCondition, { kind: 'compare' }>): Problem | undefined {
  const call = dateFunctionOf(c.path);
  const column = call && columnOf(ck, d, call.path);
  if (!column) return undefined;
  const wanted = call.fn === 'day_only' ? 'date' : 'integer';
  const operator = operatorProblem(c, wanted);
  return operator ? { message: operator, col: c.col } : valueProblem(ck, column, wanted, c, `expression ${c.path[0]}`);
}

export function conditionColumn(ck: Checker, d: Column['object'], path: string[]): Column | undefined {
  if (dateFunctionOf(path)) return undefined;
  const column = columnOf(ck, d, path);
  return column && visibleField(ck, column.object, column.field.name) ? column : undefined;
}
