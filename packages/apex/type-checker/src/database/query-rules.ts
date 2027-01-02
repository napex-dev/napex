// Checker: the rules of a query as a whole — what it may select, group, order, limit and lock (case compile/300).

import type * as A from '@napex/apex-parser';
import { dateCallRefusal, dateFunctionOf, findField, findRelationship, isEntityDefinition, overField, refusesAggregates, type AggregateFn, type SObjectDescribe } from '@napex/apex-model';
import { isNamed } from '../types/static-type.ts';
import type { Checker } from '../checker.ts';
import { boundType, columnClass, conditionColumn, dateCallProblem, filterProblem, valueProblem, type ColumnClass, type Problem } from './filters.ts';
import { columnKey, columnOf, columnProblem, custom, lookupObject, type Column } from './soql-columns.ts';
import { isAggregateQuery, isCountQuery, sobjectDescribe } from './soql.ts';

type Condition = Extract<A.SoqlCondition, { kind: 'compare' }>;
type Selected<K extends A.SoqlSelect['kind']> = Extract<A.SoqlSelect, { kind: K }>;

const UNCOUNTED = new Set<ColumnClass>(['address', 'unfilterable', 'boolean', 'time']);
const SUMMED = new Set<ColumnClass>(['decimal', 'integer']);

const found = <T>(items: readonly T[], problem: (item: T) => Problem | undefined): Problem | undefined => {
  for (const item of items) {
    const made = problem(item);
    if (made) return made;
  }
  return undefined;
};

const at = (col: number, message: string | undefined): Problem | undefined => (message ? { message, col } : undefined);

function firstCondition(c: A.SoqlCondition | undefined, problem: (c: Condition) => Problem | undefined, nested = 0): Problem | undefined {
  if (!c) return undefined;
  if (c.kind === 'compare') {
    const made = problem(c);
    return made?.col === undefined ? made : { ...made, col: made.col + nested };
  }
  if (c.kind === 'not') return firstCondition(c.item, problem, 1);
  return found(c.items, (item) => firstCondition(item, problem, 1));
}

interface Query {
  ck: Checker;
  q: A.SoqlQuery;
  d: SObjectDescribe;
  aggregate: boolean;
  grouped: ReadonlySet<string>;
}

function operatorProblem({ ck, d }: Query, fn: AggregateFn, path: string[], col: number, having = false): Problem | undefined {
  if (fn === 'grouping') return undefined;
  const column = columnOf(ck, d, path);
  if (!column) return path.length > 1 || having ? at(col, columnProblem(ck, d, path)) : at(col, d.partial ? undefined : `Invalid field: '${path[0]}'`);
  const wanted = columnClass(column.field);
  if (refusesAggregates(column.object)) return at(col, `field ${path.length > 1 ? path.join('.') : column.field.name} does not support aggregate operator ${fn.toUpperCase()}`);
  if (!wanted) return undefined;
  const refused = fn === 'sum' || fn === 'avg' ? !SUMMED.has(wanted) : UNCOUNTED.has(wanted);
  return refused ? at(col, `field ${column.field.name} does not support aggregate operator ${fn.toUpperCase()}`) : undefined;
}

function dateCallField({ ck, d }: Query, path: string[], col: number): Problem | undefined {
  const call = dateFunctionOf(path);
  const column = call && columnOf(ck, d, call.path);
  if (!call) return undefined;
  return at(col, column ? dateCallRefusal(call, column.field) : columnProblem(ck, d, call.path));
}

const isGroupedCall = ({ d, grouped }: Query, path: string[]): boolean => grouped.has(callKey(d, path)) || grouped.has(columnKey(d, dateFunctionOf(path)!.path));

const callKey = (d: SObjectDescribe, path: string[]): string => overField(path, (field) => [columnKey(d, field)])[0]!.toLowerCase();

function fieldSelected(query: Query, s: Selected<'field'>, seen: Set<string>): Problem | undefined {
  const { ck, d, aggregate, grouped } = query;
  if (dateFunctionOf(s.path)) return aggregate && !isGroupedCall(query, s.path) ? { message: `Field must be grouped: ${s.path[0]}` } : undefined;
  const unknown = at(s.col, columnProblem(ck, d, s.path));
  if (unknown) return unknown;
  const key = columnKey(d, s.path);
  const name = columnOf(ck, d, s.path)?.field.name ?? s.path.at(-1)!;
  if (aggregate) return grouped.has(key) || s.toLabel || s.format ? undefined : { message: `Field must be grouped or aggregated: ${name}` };
  if (s.toLabel || s.format) return undefined;
  if (s.alias) return { message: 'only aggregate expressions use field aliasing' };
  if (seen.has(key)) return at(s.col, `duplicate field selected: ${name}`);
  seen.add(key);
  return undefined;
}

function aggregateSelected(query: Query, s: Selected<'aggregate'>): Problem | undefined {
  const refused = operatorProblem(query, s.fn, s.path, s.col);
  if (refused || s.fn === 'grouping' || !query.grouped.has(columnKey(query.d, s.path))) return refused;
  return at(s.col, `Grouped field should not be aggregated: ${columnOf(query.ck, query.d, s.path)?.field.name ?? s.path.at(-1)}`);
}

function typeofProblem({ ck, d }: Query, s: Selected<'typeof'>): Problem | undefined {
  if (d.partial || s.path.length !== 1) return undefined;
  const written = s.path[0]!;
  const lookup = findRelationship(d, written);
  if (!lookup) return { message: `No such relation '${written}' on entity '${d.name}'. ${custom('field', '__c')}` };
  const targets = lookup.referenceTo ?? [];
  if (targets.length === 1 && !lookup.namePointing) return { message: `TYPEOF operand '${written}' is not a polymorphic relationship field` };
  const fieldsOf = (object: SObjectDescribe | undefined, paths: string[][]) => (object ? found(paths, (path): Problem | undefined => {
    const message = columnProblem(ck, object, path);
    return message ? { message } : undefined;
  }) : undefined);
  const when = found(s.whens, (w) => {
    const object = sobjectDescribe(ck, w.type);
    if (!object) return at(w.col, ck.orgTypes?.mayBeType(w.type) ? undefined : unsupportedObject(w.type));
    if (targets.length && !targets.some((t) => t.toLowerCase() === object.name.toLowerCase())) return at(w.col, `WHEN operand '${w.type}' is not a valid entity type for polymorphic field '${written}'`);
    return fieldsOf(object, w.fields);
  });
  return when ?? (s.else ? fieldsOf(lookupObject(ck, lookup), s.else) : undefined);
}

export const unsupportedObject = (name: string): string => `sObject type '${name}' is not supported. ${custom('object', '__c').replace('custom object name. Please', 'entity name. Please')}`;

function selected(query: Query): Problem | undefined {
  const seen = new Set<string>();
  const aliases = new Set<string>();
  return found(query.q.select, (s) => {
    if (s.kind === 'count' || s.kind === 'children') return undefined;
    if (s.kind === 'typeof') return typeofProblem(query, s);
    const problem = s.kind === 'field' ? fieldSelected(query, s, seen) : aggregateSelected(query, s);
    if (problem || !s.alias) return problem;
    if (aliases.has(s.alias.toLowerCase())) return { message: `duplicate alias: ${s.alias}` };
    aliases.add(s.alias.toLowerCase());
    return undefined;
  });
}

function whereProblem({ ck, d }: Query, c: Condition): Problem | undefined {
  if (c.fn) return undefined;
  if (dateFunctionOf(c.path)) return dateCallProblem(ck, d, c);
  const unknown = at(c.col, columnProblem(ck, d, c.path));
  if (unknown) return unknown;
  const column = conditionColumn(ck, d, c.path);
  return column && !c.toLabel ? filterProblem(ck, column, c) : undefined;
}

function resultClass(fn: AggregateFn, column: Column): ColumnClass | undefined {
  if (fn === 'count' || fn === 'count_distinct' || fn === 'grouping') return 'integer';
  return fn === 'avg' || fn === 'sum' ? 'decimal' : columnClass(column.field);
}

function havingProblem(query: Query, c: Condition): Problem | undefined {
  const { ck, d, grouped } = query;
  if (c.fn) {
    const column = columnOf(ck, d, c.path);
    const wanted = column && resultClass(c.fn, column);
    return column && wanted ? valueProblem(ck, column, wanted, c) : undefined;
  }
  const problem = whereProblem(query, c);
  return problem ?? ((dateFunctionOf(c.path) ? isGroupedCall(query, c.path) : grouped.has(columnKey(d, c.path))) ? undefined : { message: 'HAVING expression must be grouped or aggregated' });
}

function ordered(query: Query): Problem | undefined {
  const { ck, q, d, aggregate, grouped } = query;
  return found(q.orderBy, (o) => {
    if (o.fn) return aggregate ? undefined : { message: `Ordered field cannot be aggregated in a query that is not grouped: ${o.fn.toUpperCase()}(${o.path.join('.')})` };
    if (dateFunctionOf(o.path)) {
      if (!aggregate) return { message: `Ordered field cannot be aggregated in a query that is not grouped: ${o.path[0]}` };
      return isGroupedCall(query, o.path) ? undefined : { message: `Ordered field must be grouped: ${o.path[0]}` };
    }
    const unknown = at(o.col, columnProblem(ck, d, o.path));
    if (unknown || !aggregate || grouped.has(columnKey(d, o.path))) return unknown;
    return { message: `Ordered field must be grouped or aggregated: ${findField(d, o.path.at(-1)!)?.name ?? o.path.at(-1)}` };
  });
}

function countProblem({ q, aggregate }: Query): Problem | undefined {
  if (isCountQuery(q)) {
    if (q.orderBy.length) return { message: 'COUNT() and ORDER BY may not be used together' };
    return q.groupBy ? { message: 'COUNT() cannot be used with GROUP BY - use COUNT(Id) instead' } : undefined;
  }
  return aggregate && !q.groupBy && q.limit ? { message: 'Non-grouped query that uses overall aggregate functions cannot also use LIMIT' } : undefined;
}

function lockProblem({ q, aggregate }: Query): Problem | undefined {
  if (!q.forUpdate) return undefined;
  if (aggregate) return { message: 'Cannot lock rows for an SObject type that can not be updated: AggregateResult' };
  return q.orderBy.length ? { message: 'Explicit ORDER BY not allowed when locking rows (Id order is implied)' } : undefined;
}

export const lockRefusals = (q: A.SoqlQuery, d: SObjectDescribe): readonly Problem[] =>
  q.forUpdate && isEntityDefinition(d) ? [{ message: 'SObject type does not allow locking rows' }, { message: `Cannot lock rows for an SObject type that can not be updated: ${d.name}` }] : [];

export function boundsProblem(ck: Checker, q: A.SoqlQuery): Problem | undefined {
  const refused = (value: A.SoqlValue | undefined, name: string): Problem | undefined => {
    const t = value?.kind === 'bind' ? boundType(ck, value.expr) : undefined;
    return t && !isNamed(t, 'Integer') ? { message: `${name} expression must be of type Integer` } : undefined;
  };
  return refused(q.limit, 'Limit') ?? refused(q.offset, 'Offset');
}

export function queryRuleProblem(ck: Checker, q: A.SoqlQuery, d: SObjectDescribe, child = false): Problem | undefined {
  const aggregate = isAggregateQuery(q) || isCountQuery(q);
  const grouped = new Set((q.groupBy ?? []).map((path) => (dateFunctionOf(path) ? callKey(d, path) : columnKey(d, path))));
  const query: Query = { ck, q, d, aggregate, grouped };
  return (
    found(q.select, (s) => (s.kind === 'field' ? dateCallField(query, s.path, s.col) : undefined)) ??
    firstCondition(q.where, (c) => dateCallField(query, c.path, c.col)) ??
    (!aggregate && !child && q.select.some((s) => s.kind === 'field' && dateFunctionOf(s.path)) ? { message: 'Date-aggregate functions can only be selected in grouped queries' } : undefined) ??
    found(q.groupBy ?? [], (path) => (dateFunctionOf(path) ? undefined : at(q.groupByCols?.[q.groupBy!.indexOf(path)] ?? 1, columnProblem(ck, d, path)))) ??
    firstCondition(q.having, (c) => (c.fn ? operatorProblem(query, c.fn, c.path, c.col, true) : undefined)) ??
    selected(query) ??
    (q.aggregateInWhere ? { message: 'WHERE expressions cannot use an aggregate operator, use a HAVING clause instead' } : undefined) ??
    firstCondition(q.where, (c) => whereProblem(query, c)) ??
    countProblem(query) ??
    firstCondition(q.having, (c) => havingProblem(query, c)) ??
    ordered(query) ??
    lockProblem(query)
  );
}

