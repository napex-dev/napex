// Semi-joins: `IN (SELECT ...)` becomes the values the subquery reads, once the outer query is admitted, in the access mode the outer query runs in; the subquery counts as no query of its own (case tests/Tst_QueryModesAndViews).

import { NotImplementedError, sobjectOf, type ApexObject, type Query, type QueryCondition, type QuerySelect, type SourceLoc, type Value } from '@napex/apex-model';

type Read = (sub: Query) => ApexObject[];

export function semiJoined(q: Query, read: Read, loc: SourceLoc): Query {
  const select = q.select.map((s): QuerySelect => (s.kind === 'children' ? { ...s, query: semiJoined(s.query, read, loc) } : s));
  return q.where ? { ...q, select, where: joined(q.where, read, loc) } : { ...q, select };
}

function joined(c: QueryCondition, read: Read, loc: SourceLoc): QueryCondition {
  if (c.kind === 'not') return { ...c, item: joined(c.item, read, loc) };
  if (c.kind !== 'compare') return { ...c, items: c.items.map((item) => joined(item, read, loc)) };
  return c.semiJoin ? { ...c, value: valuesOf(c.semiJoin, read, loc) } : c;
}

function valuesOf(sub: Query, read: Read, loc: SourceLoc): Value[] {
  const [only] = sub.select;
  if (sub.select.length !== 1 || only?.kind !== 'field' || only.path.length !== 1) throw new NotImplementedError('a semi-join subquery that does not select one field of its own object', loc);
  const key = only.path[0]!.toLowerCase();
  return read(sub).flatMap((row) => sobjectOf(row)!.fields.get(key)?.value ?? []);
}
