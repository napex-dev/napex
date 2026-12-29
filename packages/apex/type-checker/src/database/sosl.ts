// Checker: inline SOSL — the search term, the objects it returns and their fields, filters and limits (case compile/300).

import type * as A from '@napex/apex-parser';
import { isNamed } from '../types/static-type.ts';
import type { Checker, Ctx } from '../checker.ts';
import { boundType } from './filters.ts';
import { queryRuleProblem, unsupportedObject, boundsProblem } from './query-rules.ts';
import { reportQuery, sobjectDescribe, typeBinds, type QueryText } from './soql.ts';

export function sosl(ck: Checker, e: A.SoslExpr, ctx: Ctx) {
  const at: QueryText = { text: e.text ?? '', lead: e.lead, loc: e.loc };
  if (e.find) ck.expr(e.find, ctx);
  const find = e.find && boundType(ck, e.find);
  if (find && !isNamed(find, 'String') && !isNamed(find, 'Id')) ck.report('Specified search expression cannot be converted to string', e.loc);
  if (!e.returning.length) ck.report('Entities should be explictly specified in SOSL call in Apex', e.loc);
  if (e.limit?.kind === 'bind') {
    ck.expr(e.limit.expr, ctx);
    const limit = boundType(ck, e.limit.expr);
    if (limit && !isNamed(limit, 'Integer')) ck.report('Specified limit expression cannot be converted to integer', e.loc);
  }
  for (const { object, query } of e.returning) {
    if (!query) continue;
    typeBinds(ck, query, ctx, () => {});
    const d = sobjectDescribe(ck, object);
    if (!d) {
      if (ck.orgTypes && !ck.orgTypes.mayBeType(object)) ck.report(unsupportedObject(object.toLowerCase()), e.loc);
      continue;
    }
    if (d.partial) continue;
    const problem = boundsProblem(ck, query) ?? queryRuleProblem(ck, query, d);
    if (problem) reportQuery(ck, at, problem);
  }
}
