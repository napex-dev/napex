// lightning-record-picker's `filter` as a SOQL condition: every criterion and all of filterLogic, or an error or a Gap. Nothing of it is left out.

import { findRelationship, parseFilterLogic, string, type Value } from '@napex/apex-model';
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import type { Json } from '../shapes.ts';
import { describeOf, fieldOf, gap, type Ui } from '../context.ts';
import { UiError } from '../errors.ts';
import { NoSuchColumn, select, selectionOf } from '../records/selection.ts';

type Object_ = { [name: string]: Json };

function invalid(ui: Ui, message: string): never {
  return gap(ui, `the error of an invalid record picker filter: ${message}`);
}

const isObject = (value: Json | undefined): value is Object_ => !!value && typeof value === 'object' && !Array.isArray(value);

export type Binds = Map<string, Value>;

export function bound(binds: Binds, text: string): string {
  const name = `p${binds.size}`;
  binds.set(name, string(text));
  return `:${name}`;
}

const COMPARISONS: { [operator: string]: string } = { eq: '=', ne: '!=', lt: '<', gt: '>', lte: '<=', gte: '>=' };
const LISTS: { [operator: string]: string } = { in: 'IN', nin: 'NOT IN' };
const EQUALITY = ['eq', 'ne'];
const ORDERED = ['eq', 'ne', 'lt', 'gt', 'lte', 'gte', 'in', 'nin'];

const TEXT = ['string', 'picklist', 'combobox', 'phone', 'email', 'url', 'textarea'];
const NUMBERS = ['int', 'long', 'double', 'currency', 'percent'];
const DATE_LITERAL = /^(TODAY|YESTERDAY|TOMORROW|(THIS|LAST|NEXT)_(WEEK|MONTH|QUARTER|YEAR)|(LAST|NEXT)_90_DAYS)$/;
const DATES: { [type: string]: RegExp } = { date: /^\d{4}-\d\d-\d\d$/, datetime: /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:?\d\d)$/ };

function operatorsOf(type: string): string[] {
  if (TEXT.includes(type)) return [...ORDERED, 'like'];
  if (type === 'id' || type === 'reference') return [...EQUALITY, 'in', 'nin'];
  if (type === 'boolean') return EQUALITY;
  return NUMBERS.includes(type) || type in DATES ? ORDERED : [];
}

function literal(ui: Ui, binds: Binds, field: FieldSchema, value: Json | undefined): string {
  function wrong(): never {
    return invalid(ui, `${JSON.stringify(value)} is no value of ${field.name}, a ${field.type} field`);
  }
  if (value === undefined) invalid(ui, `the criterion on ${field.name} has no value`);
  if (value === null) return 'null';
  if (field.type in DATES) {
    const [[key, text] = [], ...more] = isObject(value) ? Object.entries(value) : [];
    if (!more.length && key === 'value' && typeof text === 'string') {
      if (!DATES[field.type]!.test(text)) wrong();
      return text;
    }
    if (!more.length && key === 'literal' && typeof text === 'string' && DATE_LITERAL.test(text)) return text;
    return gap(ui, `the filter value ${JSON.stringify(value)} on the ${field.type} field ${field.name}`);
  }
  if (typeof value === 'object') return gap(ui, `the filter value ${JSON.stringify(value)} on the field ${field.name}`);
  if (field.type === 'boolean') {
    if (typeof value !== 'boolean') wrong();
  } else if (NUMBERS.includes(field.type)) {
    if (typeof value !== 'number') wrong();
  } else {
    if (typeof value !== 'string') wrong();
    return bound(binds, value);
  }
  return String(value);
}

export function pathField(ui: Ui, d: SObjectSchema, path: string): FieldSchema {
  const steps = path.split('.');
  select(ui, selectionOf(d), steps, false);
  let at = d;
  for (const step of steps.slice(0, -1)) {
    const to = (findRelationship(at, step) as FieldSchema).referenceTo!;
    if (to.length > 1) return gap(ui, `the path ${path} through a lookup of several objects`);
    at = describeOf(ui, to[0]!)!;
  }
  return fieldOf(at, steps.at(-1)!) ?? gap(ui, `the path ${path}, which names no field`);
}

function condition(ui: Ui, d: SObjectSchema, binds: Binds, criterion: Json): string {
  if (!isObject(criterion)) invalid(ui, 'each criterion is an object');
  const { fieldPath, operator, value, ...rest } = criterion;
  if (Object.keys(rest).length) gap(ui, `the filter property ${Object.keys(rest).join(', ')} of a criterion`);
  if (typeof fieldPath !== 'string' || typeof operator !== 'string') invalid(ui, 'each criterion has a fieldPath and an operator');
  let field: FieldSchema;
  try {
    field = pathField(ui, d, fieldPath);
  } catch (err) {
    if (err instanceof NoSuchColumn) invalid(ui, `${fieldPath} is no field of ${d.name} the user may read`);
    if (!(err instanceof UiError)) throw err;
    invalid(ui, (err.error.body as { message: string }[])[0]!.message);
  }
  if (!operatorsOf(field.type).includes(operator)) gap(ui, `the filter operator ${operator} on the ${field.type} field ${fieldPath}`);
  if (operator === 'like') {
    if (typeof value !== 'string') invalid(ui, `like takes a text, not ${JSON.stringify(value)}`);
    return `${fieldPath} LIKE ${bound(binds, value)}`;
  }
  if (operator in COMPARISONS) return `${fieldPath} ${COMPARISONS[operator]} ${literal(ui, binds, field, value)}`;
  if (!Array.isArray(value)) invalid(ui, `${operator} takes a list, not ${JSON.stringify(value)}`);
  if (!value.length) return operator === 'nin' ? 'Id != null' : 'Id = null';
  return `${fieldPath} ${LISTS[operator]} (${value.map((item) => literal(ui, binds, field, item)).join(', ')})`;
}

function combine(ui: Ui, logic: string, conditions: string[]): string {
  const used = new Set<number>();
  const made = parseFilterLogic(logic, conditions.length)?.<string>({
    item: (i) => (used.add(i), `(${conditions[i]})`),
    not: (a) => `(NOT ${a})`,
    and: (a, b) => `(${a} AND ${b})`,
    or: (a, b) => `(${a} OR ${b})`,
  });
  return made !== undefined && used.size === conditions.length ? made : invalid(ui, `the filterLogic '${logic}' does not combine the criteria 1 to ${conditions.length}`);
}

export function filterCondition(ui: Ui, d: SObjectSchema, binds: Binds, filter: Json | undefined): string | undefined {
  if (filter === undefined || filter === null) return undefined;
  if (!isObject(filter)) invalid(ui, 'it is an object with criteria');
  const { criteria, filterLogic, ...rest } = filter;
  if (Object.keys(rest).length) gap(ui, `the filter property ${Object.keys(rest).join(', ')}`);
  if (!Array.isArray(criteria)) invalid(ui, 'criteria is a list');
  const conditions = criteria.map((criterion) => condition(ui, d, binds, criterion));
  if (filterLogic !== undefined && filterLogic !== null) {
    if (typeof filterLogic !== 'string') invalid(ui, 'filterLogic is a text');
    return combine(ui, filterLogic, conditions);
  }
  return conditions.length ? conditions.map((c) => `(${c})`).join(' AND ') : undefined;
}
