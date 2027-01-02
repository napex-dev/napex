// Semi-joins: `IN (SELECT ...)` becomes the values the subquery reads, once the outer query is admitted, in the access mode the outer query runs in; the subquery counts as no query of its own (case tests/Tst_QueryModesAndViews).

import { ApexException, NotImplementedError, dateFunctionOf, sobjectOf, type ApexObject, type Query, type QueryCondition, type QuerySelect, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import { isIdField } from './ids.ts';
import { fieldAt } from './paths.ts';

type Read = (sub: Query) => ApexObject[];

export function semiJoined(at: Asking, q: Query, read: Read): Query {
  const select = q.select.map((s): QuerySelect => (s.kind === 'children' ? { ...s, query: semiJoined(at, s.query, read) } : s));
  return q.where ? { ...q, select, where: joined(at, q.where, read) } : { ...q, select };
}

function joined(at: Asking, c: QueryCondition, read: Read): QueryCondition {
  if (c.kind === 'not') return { ...c, item: joined(at, c.item, read) };
  if (c.kind !== 'compare') return { ...c, items: c.items.map((item) => joined(at, item, read)) };
  return c.semiJoin ? { ...c, value: valuesOf(at, c.semiJoin, read) } : c;
}

function valuesOf(at: Asking, sub: Query, read: Read): Value[] {
  const [only] = sub.select;
  if (sub.select.length !== 1 || only?.kind !== 'field' || only.path.length !== 1 || dateFunctionOf(only.path)) throw new NotImplementedError('a semi-join subquery that does not select one field of its own object', at.loc);
  const field = at.sobject(sub.from) && fieldAt(at, at.sobject(sub.from)!, only.path);
  if (field && !isIdField(field)) throw new ApexException('System.QueryException', `semi join sub selects can only query id fields, cannot use: '${field.name}'`);
  const key = only.path[0]!.toLowerCase();
  return read(sub).flatMap((row) => sobjectOf(row)!.fields.get(key)?.value ?? []);
}
