// lightning-record-picker's `filter` as a SOQL condition: every criterion and all of filterLogic, or an error or a Gap. Nothing of it is left out.

import { findRelationship, string, type Value } from '@napex/plugin-api';
import type { FieldSchema, SObjectSchema } from '@napex/mirror';
import type { Json } from '../live-org.ts';
import { describeOf, fieldOf, gap, type Ui } from './context.ts';
import { readError, UiError } from './errors.ts';
import { select, selectionOf } from './selection.ts';

type Object_ = { [name: string]: Json };

/** ERR_RP005 is the reference's code for an invalid filter; which mistake the org takes for one is not recorded. */
const invalid = (message: string): UiError => readError(400, 'ERR_RP005', `Invalid filter: ${message}`);

const isObject = (value: Json | undefined): value is Object_ => !!value && typeof value === 'object' && !Array.isArray(value);

/** The texts of a condition, bound rather than written into the query. */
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

/** The operators of a field's type that are built. `includes` and `excludes` are not: the SOQL engine has neither. */
function operatorsOf(type: string): string[] {
  if (TEXT.includes(type)) return [...ORDERED, 'like'];
  if (type === 'id' || type === 'reference') return [...EQUALITY, 'in', 'nin'];
  if (type === 'boolean') return EQUALITY;
  return NUMBERS.includes(type) || type in DATES ? ORDERED : [];
}

/** One value of a field's type as SOQL writes it, a text as a bind. */
function literal(ui: Ui, binds: Binds, field: FieldSchema, value: Json | undefined): string {
  const wrong = () => invalid(`${JSON.stringify(value)} is no value of ${field.name}, a ${field.type} field`);
  if (value === undefined) throw invalid(`the criterion on ${field.name} has no value`);
  if (value === null) return 'null';
  if (field.type in DATES) {
    const [[key, text] = [], ...more] = isObject(value) ? Object.entries(value) : [];
    if (!more.length && key === 'value' && typeof text === 'string') {
      if (!DATES[field.type]!.test(text)) throw wrong();
      return text;
    }
    if (!more.length && key === 'literal' && typeof text === 'string' && DATE_LITERAL.test(text)) return text;
    return gap(ui, `the filter value ${JSON.stringify(value)} on the ${field.type} field ${field.name}`);
  }
  if (typeof value === 'object') return gap(ui, `the filter value ${JSON.stringify(value)} on the field ${field.name}`);
  if (field.type === 'boolean') {
    if (typeof value !== 'boolean') throw wrong();
  } else if (NUMBERS.includes(field.type)) {
    if (typeof value !== 'number') throw wrong();
  } else {
    if (typeof value !== 'string') throw wrong();
    return bound(binds, value);
  }
  return String(value);
}

/** The field a path ends in, which the user must be able to read. */
export function pathField(ui: Ui, d: SObjectSchema, path: string): FieldSchema {
  const steps = path.split('.');
  select(ui, selectionOf(d), steps, false);
  let at = d;
  for (const step of steps.slice(0, -1)) {
    const to = (findRelationship(at, step) as FieldSchema).referenceTo!;
    if (to.length > 1) return gap(ui, `the path ${path} through a lookup of several objects`);
    at = describeOf(ui, to[0]!)!;
  }
  // A relationship without a field of it.
  return fieldOf(at, steps.at(-1)!) ?? gap(ui, `the path ${path}, which names no field`);
}

function condition(ui: Ui, d: SObjectSchema, binds: Binds, criterion: Json): string {
  if (!isObject(criterion)) throw invalid('each criterion is an object');
  const { fieldPath, operator, value, ...rest } = criterion;
  if (Object.keys(rest).length) gap(ui, `the filter property ${Object.keys(rest).join(', ')} of a criterion`);
  if (typeof fieldPath !== 'string' || typeof operator !== 'string') throw invalid('each criterion has a fieldPath and an operator');
  let field: FieldSchema;
  try {
    field = pathField(ui, d, fieldPath);
  } catch (err) {
    if (!(err instanceof UiError)) throw err;
    throw invalid((err.error.body as { message: string }[])[0]!.message);
  }
  if (!operatorsOf(field.type).includes(operator)) gap(ui, `the filter operator ${operator} on the ${field.type} field ${fieldPath}`);
  if (operator === 'like') {
    if (typeof value !== 'string') throw invalid(`like takes a text, not ${JSON.stringify(value)}`);
    return `${fieldPath} LIKE ${bound(binds, value)}`;
  }
  if (operator in COMPARISONS) return `${fieldPath} ${COMPARISONS[operator]} ${literal(ui, binds, field, value)}`;
  if (!Array.isArray(value)) throw invalid(`${operator} takes a list, not ${JSON.stringify(value)}`);
  // SOQL has no empty list: nothing is in it.
  if (!value.length) return operator === 'nin' ? 'Id != null' : 'Id = null';
  return `${fieldPath} ${LISTS[operator]} (${value.map((item) => literal(ui, binds, field, item)).join(', ')})`;
}

/** `(1 OR 2) AND NOT 3` over the conditions: NOT before AND before OR, and every criterion named. */
function combine(logic: string, conditions: string[]): string {
  const tokens = logic.toUpperCase().match(/\d+|[A-Z]+|\S/g) ?? [];
  const wrong = () => invalid(`the filterLogic '${logic}' does not combine the criteria 1 to ${conditions.length}`);
  const used = new Set<number>();
  let at = 0;
  const take = (token: string) => tokens[at] === token && ++at > 0;
  const joined = (word: 'OR' | 'AND', next: () => string): string => {
    const parts = [next()];
    while (take(word)) parts.push(next());
    return parts.length > 1 ? `(${parts.join(` ${word} `)})` : parts[0]!;
  };
  const either = (): string => joined('OR', both);
  const both = (): string => joined('AND', negated);
  const negated = (): string => {
    if (take('NOT')) return `(NOT ${negated()})`;
    if (take('(')) {
      const inner = either();
      if (!take(')')) throw wrong();
      return inner;
    }
    const index = /^\d+$/.test(tokens[at] ?? '') ? Number(tokens[at++]) : 0;
    if (!conditions[index - 1]) throw wrong();
    used.add(index);
    return `(${conditions[index - 1]})`;
  };
  const made = either();
  if (at < tokens.length || used.size < conditions.length) throw wrong();
  return made;
}

/** The condition of a filter, undefined when there is none. */
export function filterCondition(ui: Ui, d: SObjectSchema, binds: Binds, filter: Json | undefined): string | undefined {
  if (filter === undefined || filter === null) return undefined;
  if (!isObject(filter)) throw invalid('it is an object with criteria');
  const { criteria, filterLogic, ...rest } = filter;
  if (Object.keys(rest).length) gap(ui, `the filter property ${Object.keys(rest).join(', ')}`);
  if (!Array.isArray(criteria)) throw invalid('criteria is a list');
  const conditions = criteria.map((criterion) => condition(ui, d, binds, criterion));
  if (filterLogic !== undefined && filterLogic !== null) {
    if (typeof filterLogic !== 'string') throw invalid('filterLogic is a text');
    return combine(filterLogic, conditions);
  }
  return conditions.length ? conditions.map((c) => `(${c})`).join(' AND ') : undefined;
}
