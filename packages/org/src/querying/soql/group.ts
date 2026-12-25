// Grouping: an aggregate query's columns and what the org refuses of them, its groups, and the AggregateResult rows (cases soql/049-061, 125, 195).
import { ApexException, NotImplementedError, dateFunctionOf, findRelationship, integer, newSObject, setField, sobjectOf, type AggregateFn, type Query, type QueryCondition, type SObjectDescribe, type Value } from '@napex/apex-model';
import { filterableType, type StoredRecord } from '../../records/index.ts';
import type { Answer, Asking } from '../querier.ts';
import { idOrderKey, page, sortedBy } from '../ordering/order.ts';
import { aggregate, groupMatches, groupRecords, groupingSets, keyOf } from './aggregate-functions.ts';
import { uncatchable } from './errors.ts';
import { holds } from './filter.ts';
import { fieldAt, isIdPath, orderKeyAt, valueAt } from './paths.ts';
import { noRelationship } from './relationships.ts';

export function isAggregate(q: Query): boolean {
  return !!q.groupBy || q.select.some((s) => s.kind === 'aggregate');
}

const samePath = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x.toLowerCase() === b[i]!.toLowerCase());

const NUMERIC = new Set(['int', 'long', 'double', 'currency', 'percent']);
const ORDERED = new Set(['string', 'int', 'long', 'double', 'currency', 'percent', 'date', 'datetime', 'id', 'reference']);

interface Column {
  name: string;
  path: string[];
  fn?: AggregateFn;
}

interface Group {
  rows: StoredRecord[];
  kept?: boolean[];
}

export function aggregateColumns(at: Asking, d: SObjectDescribe, q: Query): Column[] {
  const groupBy = q.groupBy ?? [];
  if (q.select.some((s) => s.kind === 'count')) throw uncatchable('COUNT() cannot be used with GROUP BY - use COUNT(Id) instead');
  for (const g of groupBy) {
    const rollup = fieldAt(at, d, g);
    if (rollup?.rollup && !rollup.rollup.groupable) throw uncatchable(`field '${rollup.name}' can not be grouped in a query call`);
  }
  const isGrouped = (path: readonly string[]) => groupBy.some((g) => samePath(g, path));
  const written = (path: readonly string[], what: string) => {
    if (path.length > 1) throw new NotImplementedError(`${what} for ${path.join('.')}, a field of a parent record`, at.loc);
    return path[0]!;
  };

  const columns: Column[] = [];
  const aliases = new Map<string, string>();
  let expr = 0;
  for (const s of q.select) {
    if (s.kind === 'children') throw new NotImplementedError('a child subquery in an aggregate query', at.loc);
    if (s.kind === 'typeof') throw new NotImplementedError('TYPEOF in an aggregate query', at.loc);
    if (s.kind === 'count') continue;
    if (s.alias) {
      const seen = aliases.get(s.alias.toLowerCase());
      if (seen === s.alias) throw new ApexException('System.QueryException', `duplicate alias: ${s.alias}`);
      if (seen) throw new NotImplementedError(`aliases ${seen} and ${s.alias}, which differ only in case`, at.loc);
      aliases.set(s.alias.toLowerCase(), s.alias);
    }
    if (s.kind === 'field') {
      if (!isGrouped(s.path)) throw uncatchable(`Field must be grouped or aggregated: ${written(s.path, 'the error "Field must be grouped or aggregated"')}`);
      columns.push({ name: s.alias ?? (dateFunctionOf(s.path) ? `expr${expr++}` : fieldAt(at, d, s.path)!.name), path: s.path });
      continue;
    }
    if (s.fn === 'grouping') {
      if (!isGrouped(s.path)) throw new NotImplementedError('GROUPING() of a field that is not grouped', at.loc);
      columns.push({ name: s.alias ?? `expr${expr++}`, path: s.path, fn: 'grouping' });
      continue;
    }
    checkAggregate(at, d, s.fn, s.path);
    if (isGrouped(s.path)) {
      if (s.fn !== 'count') throw new NotImplementedError(`${s.fn.toUpperCase()} of a field that is grouped`, at.loc);
      throw new ApexException('System.QueryException', `Grouped field should not be aggregated: ${written(s.path, 'the error "Grouped field should not be aggregated"')}`);
    }
    columns.push({ name: s.alias ?? `expr${expr++}`, path: s.path, fn: s.fn });
  }

  for (const o of q.orderBy) {
    if (!o.fn && !isGrouped(o.path)) throw uncatchable(`Ordered field must be grouped or aggregated: ${written(o.path, 'the error "Ordered field must be grouped or aggregated"')}`);
    if (o.fn) checkAggregate(at, d, o.fn, o.path);
  }
  const having = (c: QueryCondition): void => {
    if (c.kind === 'not') return having(c.item);
    if (c.kind !== 'compare') return c.items.forEach(having);
    if (!c.fn) {
      if (!isGrouped(c.path)) throw uncatchable('HAVING expression must be grouped or aggregated');
      return;
    }
    checkAggregate(at, d, c.fn, c.path);
    const values = Array.isArray(c.value) ? c.value : [c.value];
    const id = (c.fn === 'min' || c.fn === 'max') && isIdPath(at, d, c.path);
    if (!id && values.some((v) => v?.t === 'String')) {
      if (c.fn !== 'sum' && c.fn !== 'avg') throw new NotImplementedError(`HAVING ${c.fn.toUpperCase()}(...) compared with text`, at.loc);
      throw new ApexException('System.QueryException', `value of filter criterion for expression ${c.fn.toUpperCase()}(${c.path.join('.')}) must be of type double and should not be enclosed in quotes`);
    }
  };
  if (q.having) having(q.having);

  return columns;
}

export function grouped(at: Asking, d: SObjectDescribe, records: StoredRecord[], q: Query, columns: Column[]): Answer {
  const groupBy = q.groupBy ?? [];
  const groups: Group[] = [];
  if (!q.groupBy) groups.push({ rows: records });
  else {
    const keyFor = (r: StoredRecord, kept?: boolean[]) => JSON.stringify(groupBy.map((g, i) => (kept && !kept[i] ? null : keyOf(valueAt(at, d, r, g, q.allRows)))));
    groups.push(...groupRecords(records, q.grouping ? groupingSets(groupBy.length, q.grouping) : [undefined], keyFor, () => new NotImplementedError('GROUP BY values that differ only in case', at.loc)));
  }

  if (q.groupBy && !q.orderBy.length) {
    const isNull = (g: Group) => (g.rows.length ? valueAt(at, d, g.rows[0], groupBy[0]!, q.allRows) === null : false);
    groups.splice(0, groups.length, ...groups.filter(isNull), ...groups.filter((g) => !isNull(g)));
  }

  const valueOf = (g: Group, path: readonly string[], fn: AggregateFn | undefined): Value => {
    const i = groupBy.findIndex((p) => samePath(p, path));
    if (fn === 'grouping') return integer(g.kept && !g.kept[i] ? 1 : 0);
    if (fn) return aggregate(g.rows.map((r) => valueAt(at, d, r, path, q.allRows)), fn, isIdPath(at, d, path) ? idOrderKey : undefined);
    if (g.kept && i >= 0 && !g.kept[i]) return null;
    return g.rows.length ? valueAt(at, d, g.rows[0], path, q.allRows) : null;
  };
  const kept = q.having ? groups.filter((g) => groupMatches(q.having!, (c) => holds(at, d, c, valueOf(g, c.path, c.fn)))) : groups;
  const byFunction = new Set<AggregateFn>(['count', 'count_distinct', 'sum', 'avg', 'grouping']);
  const sorted = sortedBy(kept, q.orderBy, (g, o) => (o.fn && byFunction.has(o.fn) ? valueOf(g, o.path, o.fn) : orderKeyAt(at, d, o.path, valueOf(g, o.path, o.fn))));
  const describe: SObjectDescribe = { name: 'AggregateResult', fields: columns.map((c) => ({ name: c.name, type: 'anyType' })) };
  const functions = columns.flatMap((c) => (c.fn && c.fn !== 'grouping' ? [c.fn] : []));
  let queryRows = 0;
  const rows = page(sorted, q).map((g) => {
    const row = newSObject(describe);
    const state = sobjectOf(row)!;
    for (const [i, c] of columns.entries()) setField(state, describe.fields[i]!, valueOf(g, c.path, c.fn));
    queryRows += functions.length && functions.every((fn) => fn === 'count') ? 1 : g.rows.length;
    return row;
  });
  return { type: describe.name, rows, queryRows };
}

function checkAggregate(at: Asking, d: SObjectDescribe, fn: AggregateFn, path: readonly string[]): void {
  if (fn === 'grouping') return;
  const f = fieldAt(at, d, path);
  if (!f) {
    if (path.length > 1 && !findRelationship(d, path[0]!)) throw noRelationship(path[0]!);
    if (path.length > 1) throw new NotImplementedError(`${fn.toUpperCase()} of ${path.join('.')}, which the schema does not list`, at.loc, 'project-data');
    throw new ApexException('System.QueryException', `Invalid field: '${path[0]}'`);
  }
  if ((f.type === 'textarea' && !filterableType(f)) || (fn === 'count_distinct' && f.type === 'multipicklist')) throw unsupportedAggregate(f.name, fn);
  if (fn === 'count' || fn === 'count_distinct') return;
  const numeric = fn === 'sum' || fn === 'avg';
  if (numeric ? NUMERIC.has(f.type) : ORDERED.has(f.type)) return;
  if (f.type === 'picklist' && !numeric) throw new NotImplementedError(`${fn.toUpperCase()} of ${f.name}, a picklist: the org orders its values as the picklist does`, at.loc);
  if (numeric && (f.type === 'string' || f.type === 'picklist')) throw unsupportedAggregate(f.name, fn);
  throw new NotImplementedError(`${fn.toUpperCase()} of ${f.name}, a ${f.type} field`, at.loc);
}

const unsupportedAggregate = (field: string, fn: AggregateFn) => new ApexException('System.QueryException', `field ${field} does not support aggregate operator ${fn.toUpperCase()}`);
