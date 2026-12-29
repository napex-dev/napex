// Checker: initializers — whether the org refuses a value between the braces of a List, Set, Map or array: stricter than an assignment, and a query is typed by what the collection holds (cases compile/230-239, 244).

import type * as A from '@napex/apex-parser';
import { hasUnknown, type Checker } from '../checker.ts';
import { isAggregateQuery, isCountQuery, sobjectDescribe } from '../database/soql.ts';
import { kindOfValue, refusedKind } from '../types/conversions.ts';
import { besideNull, refusedType, trusted } from '../types/narrowing.ts';
import { UNKNOWN, isNamed, named, sameStatic, sobjectType, type Named, type StaticType } from '../types/static-type.ts';

function holdsLooseType(t: Named): boolean {
  return isNamed(t, 'Object') || (isNamed(t, 'SObject') && !t.sobject) || t.args.some((a) => a.kind === 'named' && holdsLooseType(a));
}

function queryType(ck: Checker, query: A.SoqlQuery, element: Named): StaticType {
  if (isCountQuery(query)) return named('Integer');
  const from = isAggregateQuery(query) ? named('AggregateResult') : sobjectDescribe(ck, query.from);
  if (!from) return UNKNOWN;
  const record = 'kind' in from ? from : sobjectType(from);
  const takesRecord = isNamed(element, 'Object') || isNamed(element, 'SObject') || sameStatic(record, element);
  return takesRecord ? element : named('List', [record]);
}

const takesRecords = (from: Named, to: Named): boolean => {
  const [records, wanted] = [from.args[0], isNamed(to, 'List') ? to.args[0] : undefined];
  return !!records && !!wanted && (isNamed(wanted, 'SObject') || isNamed(wanted, 'Object') || sameStatic(records, wanted));
};

function refusedQuery(ck: Checker, query: A.SoqlQuery, to: Named): StaticType | undefined {
  const from = queryType(ck, query, to);
  if (from.kind !== 'named' || from === to || isNamed(to, 'Object')) return undefined;
  if (isNamed(from, 'Integer')) return ck.assignable(from, to) === 'no' || refusedKind(ck, from, to) ? from : undefined;
  if (isNamed(to, 'List')) return takesRecords(from, to) ? undefined : from;
  return refusedKind(ck, from, to) ? from : undefined;
}

export function refusedFirstValue(ck: Checker, value: A.Expr, type: StaticType, to: StaticType): StaticType | undefined {
  if (to.kind !== 'named' || hasUnknown(to)) return undefined;
  if (value.kind === 'Soql') return refusedQuery(ck, value.query, to);
  const refused = refusedType(ck, value, type, to);
  if (refused) return refused;
  const [held, from] = besideNull(ck, value, type);
  if (from.kind !== 'named' || hasUnknown(from)) return undefined;
  const guessed = holdsLooseType(from) || [from, to].some((t) => kindOfValue(ck, t) === 'native');
  if (guessed && !trusted(held)) return undefined;
  return refusedKind(ck, from, to) ? from : undefined;
}
