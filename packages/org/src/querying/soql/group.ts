// Grouping: an aggregate query's columns and what the org refuses of them, its groups, and the AggregateResult rows (cases soql/049-061, 125, 195, 584, 589).
import { ApexException, NotImplementedError, dateFunctionOf, findRelationship, idValue, integer, isCustomMetadata, queryUnexpected, refusesAggregates, newSObject, setField, sobjectOf, type AggregateFn, type Query, type QueryCondition, type SObjectDescribe, type Value } from '@napex/apex-model';
import { filterableType, type StoredRecord } from '../../records/index.ts';
import type { Answer, Asking } from '../querier.ts';
import { page, sortedBy } from '../ordering/order.ts';
import { aggregate, groupMatches, differOnlyInCase, groupKeyOf, groupRecords, groupingSets, shownSpelling } from './aggregate-functions.ts';
import { groupHolds } from './filter.ts';
import { columnFieldAt, fieldAt, isIdPath, orderKeyAt, valueAt } from './paths.ts';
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
  formatted?: true;
}

interface Group {
  rows: StoredRecord[];
  kept?: boolean[];
}

export function aggregateColumns(at: Asking, d: SObjectDescribe, q: Query): Column[] {
  const groupBy = q.groupBy ?? [];
  if (q.select.some((s) => s.kind === 'count')) throw queryUnexpected('COUNT() cannot be used with GROUP BY - use COUNT(Id) instead', 'caught');
  for (const g of groupBy) {
    const rollup = fieldAt(at, d, g);
    if (rollup?.rollup && !rollup.rollup.groupable) throw queryUnexpected(`field '${rollup.name}' can not be grouped in a query call`, 'uncaught');
  }
  const isGrouped = (path: readonly string[]) => groupBy.some((g) => samePath(g, path));
  const isWorkable = (path: readonly string[]): boolean => {
    if (isGrouped(path)) return true;
    const call = dateFunctionOf(path);
    if (!call || !isGrouped(call.path)) return false;
    if (q.grouping || call.converted) throw new NotImplementedError(`${path[0]} where its field is grouped${q.grouping ? ` by ${q.grouping.toUpperCase()}` : ''}`, at.loc);
    return true;
  };
  const mustBeGrouped = (path: readonly string[], what: string) => (dateFunctionOf(path) ? queryUnexpected(`${what} must be grouped: ${path[0]}`, 'caught') : refused(path, `${what} must be grouped or aggregated: ${named(path)}`));
  const named = (path: readonly string[]) => (path.length > 1 ? columnFieldAt(at, d, path)!.name : path[0]!);
  const refused = (path: readonly string[], message: string) => (path.length > 1 ? new ApexException('System.QueryException', message) : queryUnexpected(message, 'caught'));

  const columns: Column[] = [];
  const aliases = new Map<string, string>();
  const unaliased = new Set<string>();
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
      if (!isWorkable(s.path)) throw mustBeGrouped(s.path, 'Field');
      const name = s.alias ?? (dateFunctionOf(s.path) ? `expr${expr++}` : columnFieldAt(at, d, s.path)!.name);
      if (!s.alias) {
        if (unaliased.has(name)) throw new ApexException('System.QueryException', `duplicate alias: ${name}`);
        unaliased.add(name);
      }
      columns.push({ name, path: s.path, ...(s.format && dateFunctionOf(s.path) ? { formatted: true as const } : {}) });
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
      throw new ApexException('System.QueryException', `Grouped field should not be aggregated: ${named(s.path)}`);
    }
    columns.push({ name: s.alias ?? `expr${expr++}`, path: s.path, fn: s.fn });
  }

  const repeated = groupBy.find((g, i) => groupBy.slice(0, i).some((before) => samePath(before, g)));
  if (repeated) throw queryUnexpected(`duplicate grouping expression: ${repeated.join('.')}`, 'uncaught');
  for (const o of q.orderBy) {
    if (!o.fn && !isWorkable(o.path)) throw mustBeGrouped(o.path, 'Ordered field');
    if (o.fn) checkAggregate(at, d, o.fn, o.path);
  }
  const having = (c: QueryCondition): void => {
    if (c.kind === 'not') return having(c.item);
    if (c.kind !== 'compare') return c.items.forEach(having);
    if (!c.fn) {
      if (!isWorkable(c.path)) throw refused(c.path, 'HAVING expression must be grouped or aggregated');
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
  if (isCustomMetadata(d)) throw new NotImplementedError('GROUP BY on a custom metadata type', at.loc);

  return columns;
}

export function grouped(at: Asking, d: SObjectDescribe, records: StoredRecord[], q: Query, columns: Column[]): Answer {
  const groupBy = q.groupBy ?? [];
  const groups: Group[] = [];
  const columnsRead = new Map<string, Map<StoredRecord, Value>>();
  const readAt = (r: StoredRecord, path: readonly string[]): Value => {
    const key = path.join('.').toLowerCase();
    let column = columnsRead.get(key);
    if (!column) columnsRead.set(key, (column = new Map()));
    let v = column.get(r);
    if (v === undefined) column.set(r, (v = valueAt(at, d, r, path, q.allRows, 'grouping by')));
    return v;
  };
  const valuesOf = (g: Group, path: readonly string[]) => g.rows.map((r) => readAt(r, path));
  if (!q.groupBy) groups.push({ rows: records });
  else {
    const keyFor = (r: StoredRecord, kept?: boolean[]) => JSON.stringify(groupBy.map((g, i) => (kept && !kept[i] ? null : groupKeyOf(readAt(r, g)))));
    groups.push(...groupRecords(records, q.grouping ? groupingSets(groupBy.length, q.grouping) : [undefined], keyFor));
    for (const g of groups) for (const [i, path] of groupBy.entries()) if (!g.kept || g.kept[i]) checkSpellings(at, d, path, valuesOf(g, path));
  }

  if (q.groupBy && !q.orderBy.length) {
    const isNull = (g: Group) => (g.rows.length ? readAt(g.rows[0]!, groupBy[0]!) === null : false);
    groups.splice(0, groups.length, ...groups.filter(isNull), ...groups.filter((g) => !isNull(g)));
  }

  const worked = new Map<Group, Map<string, Value>>();
  const valueOf = (g: Group, path: readonly string[], fn: AggregateFn | undefined): Value => {
    let known = worked.get(g);
    if (!known) worked.set(g, (known = new Map()));
    const key = `${fn ?? ''}:${path.join('.').toLowerCase()}`;
    let v = known.get(key);
    if (v === undefined) known.set(key, (v = workOut(g, path, fn)));
    return v;
  };
  const workOut = (g: Group, path: readonly string[], fn: AggregateFn | undefined): Value => {
    const i = groupBy.findIndex((p) => samePath(p, path));
    if (fn === 'grouping') return integer(g.kept && !g.kept[i] ? 1 : 0);
    if (fn) {
      const values = valuesOf(g, path);
      if (fn === 'count_distinct' || fn === 'min' || fn === 'max') checkSpellings(at, d, path, values);
      return aggregate(values, fn, (v) => orderKeyAt(at, d, path, v));
    }
    if (g.kept && i >= 0 && !g.kept[i]) return null;
    return shownSpelling(valuesOf(g, path));
  };
  const kept = q.having ? groups.filter((g) => groupMatches(q.having!, (c, negated) => groupHolds(at, d, c, valueOf(g, c.path, c.fn), negated))) : groups;
  const byFunction = new Set<AggregateFn>(['count', 'count_distinct', 'sum', 'avg', 'grouping']);
  const sorted = sortedBy(kept, q.orderBy, (g, o) => (o.fn && byFunction.has(o.fn) ? valueOf(g, o.path, o.fn) : orderKeyAt(at, d, o.path, valueOf(g, o.path, o.fn))));
  const describe: SObjectDescribe = { name: 'AggregateResult', fields: columns.map((c) => ({ name: c.name, type: 'anyType' })) };
  const functions = columns.flatMap((c) => (c.fn && c.fn !== 'grouping' ? [c.fn] : []));
  let queryRows = 0;
  const shown = page(sorted, q);
  const formatted = shown.length ? columns.find((c) => c.formatted) : undefined;
  if (formatted) throw new NotImplementedError(`the text of FORMAT(${formatted.path[0]})`, at.loc);
  const rows = shown.map((g) => {
    const row = newSObject(describe);
    const state = sobjectOf(row)!;
    for (const [i, c] of columns.entries()) {
      const v = valueOf(g, c.path, c.fn);
      setField(state, describe.fields[i]!, v?.t === 'String' && isIdPath(at, d, c.path) ? idValue(v.v) : v);
    }
    queryRows += functions.length && functions.every((fn) => fn === 'count') ? 1 : g.rows.length;
    return row;
  });
  return { type: describe.name, rows, queryRows };
}

function checkSpellings(at: Asking, d: SObjectDescribe, path: readonly string[], values: Value[]): void {
  if (!differOnlyInCase(values)) return;
  const f = fieldAt(at, d, path);
  if (f?.type === 'picklist') throw new NotImplementedError(`grouping unlisted values of ${f.name}, a picklist, that differ only in case`, at.loc);
  if (f?.caseSensitive) throw new NotImplementedError(`grouping values of ${f.name}, a case-sensitive field, that differ only in case`, at.loc);
}

function checkAggregate(at: Asking, d: SObjectDescribe, fn: AggregateFn, path: readonly string[]): void {
  if (fn === 'grouping') return;
  const f = columnFieldAt(at, d, path);
  if (!f) {
    if (path.length > 1 && !findRelationship(d, path[0]!)) throw noRelationship(path[0]!);
    if (path.length > 1) throw new NotImplementedError(`${fn.toUpperCase()} of ${path.join('.')}, which the schema does not list`, at.loc, 'project-data');
    throw new ApexException('System.QueryException', `Invalid field: '${path[0]}'`);
  }
  if (refusesAggregates(d)) throw unsupportedAggregate(path.length > 1 ? path.join('.') : f.name, fn);
  if ((f.type === 'textarea' && !filterableType(f)) || f.type === 'multipicklist') throw unsupportedAggregate(f.name, fn);
  if (fn === 'count' || fn === 'count_distinct') return;
  const numeric = fn === 'sum' || fn === 'avg';
  if (numeric ? NUMERIC.has(f.type) : ORDERED.has(f.type)) return;
  if (f.type === 'picklist' && !numeric) {
    if (fieldAt(at, d, path)?.picklist?.length) return;
    throw new NotImplementedError(`${fn.toUpperCase()} of ${f.name}, a picklist whose values the schema does not list, or one of a polymorphic parent`, at.loc);
  }
  if (numeric && (f.type === 'string' || f.type === 'picklist')) throw unsupportedAggregate(f.name, fn);
  throw new NotImplementedError(`${fn.toUpperCase()} of ${f.name}, a ${f.type} field`, at.loc);
}

const unsupportedAggregate = (field: string, fn: AggregateFn) => new ApexException('System.QueryException', `field ${field} does not support aggregate operator ${fn.toUpperCase()}`);
