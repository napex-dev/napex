// The query engine: a field written with the name of the queried object in front (`Account.Name` on Account), in SELECT, WHERE, ORDER BY, GROUP BY and HAVING, is the field itself (case soql/141).

import { findRelationship, type Query, type QueryCondition, type QuerySelect, type SObjectDescribe } from '@napex/plugin-api';

/** The query with every such path shortened; a query that has none is returned as it is. */
export function unqualified(d: SObjectDescribe, q: Query): Query {
  const own = d.name.toLowerCase();
  const short = (path: string[]): string[] => (path.length > 1 && path[0]!.toLowerCase() === own && !findRelationship(d, path[0]!) ? path.slice(1) : path);
  const condition = (c: QueryCondition | undefined): QueryCondition | undefined => {
    if (!c) return c;
    switch (c.kind) {
      case 'and':
      case 'or':
        return { ...c, items: c.items.map((i) => condition(i)!) };
      case 'not':
        return { ...c, item: condition(c.item)! };
      case 'compare':
        return { ...c, path: short(c.path) };
    }
  };
  const select = (s: QuerySelect): QuerySelect => {
    if (s.kind === 'field' || s.kind === 'aggregate') return { ...s, path: short(s.path) };
    if (s.kind === 'typeof') return { ...s, path: short(s.path) };
    return s;
  };
  const out: Query = {
    ...q,
    select: q.select.map(select),
    orderBy: q.orderBy.map((o) => ({ ...o, path: short(o.path) })),
  };
  const where = condition(q.where);
  if (where) out.where = where;
  if (q.groupBy) out.groupBy = q.groupBy.map(short);
  const having = condition(q.having);
  if (having) out.having = having;
  return out;
}
