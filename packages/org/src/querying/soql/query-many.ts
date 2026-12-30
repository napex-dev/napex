// The one query the org makes for the Get Records of several interviews of a save (case dml/201), and each interview's own rows from it.

import type { ApexObject, Query, QueryCondition } from '@napex/apex-model';
import type { OrgRun } from '@napex/org/records';
import type { Querier } from '../querier.ts';
import { countedQuery, query } from './query.ts';

function keyOf(q: Query): string | undefined {
  try {
    return JSON.stringify(q, (_k, v) => (typeof v === 'bigint' ? `${v}n` : v));
  } catch {
    return undefined;
  }
}

function merged(queries: readonly Query[]): Query {
  const first = queries[0]!;
  const { limit: _limit, where: _where, ...rest } = first;
  const wheres = new Map<string, QueryCondition>();
  for (const q of queries) if (q.where) wheres.set(keyOf({ ...q, select: [], orderBy: [] }) ?? String(wheres.size), q.where);
  const items = [...wheres.values()];
  if (queries.some((q) => !q.where) || !items.length) return rest;
  return { ...rest, where: items.length === 1 ? items[0]! : { kind: 'or', items } };
}

export function queryMany(run: OrgRun, querier: Querier, queries: readonly Query[]): ApexObject[][] {
  countedQuery(run, querier, queries.length === 1 ? queries[0]! : merged(queries));
  const done = new Map<string, ApexObject[]>();
  return queries.map((q) => {
    const key = keyOf(q);
    const seen = key === undefined ? undefined : done.get(key);
    if (seen) return seen;
    const { rows } = query(run, querier, q);
    if (key !== undefined) done.set(key, rows);
    return rows;
  });
}
