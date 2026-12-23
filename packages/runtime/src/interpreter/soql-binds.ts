// Interpreter: the bind expressions of a SOQL query, in the order they are compiled.

import type * as A from '@napex/parser';

/** Every bind expression of a query and its subqueries. */
export function bindsOf(q: A.SoqlQuery): A.Expr[] {
  const out: A.Expr[] = [];
  const value = (v: A.SoqlValue | undefined): void => {
    if (v?.kind === 'bind') out.push(v.expr);
    else if (v?.kind === 'list') v.items.forEach(value);
    else if (v?.kind === 'subquery') out.push(...bindsOf(v.query));
  };
  const cond = (c: A.SoqlCondition | undefined): void => {
    if (!c) return;
    if (c.kind === 'not') cond(c.item);
    else if (c.kind === 'compare') value(c.value);
    else c.items.forEach(cond);
  };
  for (const s of q.select) if (s.kind === 'children') out.push(...bindsOf(s.query));
  cond(q.where);
  cond(q.having);
  value(q.limit);
  value(q.offset);
  return out;
}
