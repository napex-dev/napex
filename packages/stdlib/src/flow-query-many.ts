// The one query the org makes for the Get Records of several interviews of a save (case dml/201), and each interview's own rows from it.

import type { ApexObject, NativeContext, Query, QueryCondition } from '@napex/plugin-api';
import { counting } from './limits.ts';
import { runQuery } from './soql.ts';

const countedQuery = counting(runQuery);
const rowsOf = (list: unknown): ApexObject[] => (list as { v: { native: { items: { v: ApexObject }[] } } }).v.native.items.map((item) => item.v);

/** A query's text, to find the queries that are the same one; undefined when a value does not serialise. */
function keyOf(q: Query): string | undefined {
  try {
    return JSON.stringify(q, (_k, v) => (typeof v === 'bigint' ? `${v}n` : v));
  } catch {
    return undefined;
  }
}

/** All the filters in one: the rows any query wants, in the first query's order, with no limit. */
function merged(queries: readonly Query[]): Query {
  const first = queries[0]!;
  const { limit: _limit, where: _where, ...rest } = first;
  const wheres = new Map<string, QueryCondition>();
  for (const q of queries) if (q.where) wheres.set(keyOf({ ...q, select: [], orderBy: [] }) ?? String(wheres.size), q.where);
  const items = [...wheres.values()];
  if (queries.some((q) => !q.where) || !items.length) return rest;
  return { ...rest, where: items.length === 1 ? items[0]! : { kind: 'or', items } };
}

/**
 * Counts one query (and its rows) for all of them. Each query then runs on its own, uncounted, for its rows: the same answer as
 * picking its rows from the merged one.
 */
export function queryMany(ctx: NativeContext, queries: readonly Query[]): ApexObject[][] {
  countedQuery(ctx, merged(queries));
  const done = new Map<string, ApexObject[]>();
  return queries.map((q) => {
    const key = keyOf(q);
    const seen = key === undefined ? undefined : done.get(key);
    if (seen) return seen;
    const rows = rowsOf(runQuery(ctx, q));
    if (key !== undefined) done.set(key, rows);
    return rows;
  });
}
