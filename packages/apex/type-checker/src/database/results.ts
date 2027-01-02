// Checker: what a query or search gives — the targets it is assigned to and the loop variables that iterate over it (cases compile/300, 331, 332).

import type * as A from '@napex/apex-parser';
import { NUMERIC_RANK, UNKNOWN, bareName, isNamed, isScalar, named, sobjectType, type Named, type StaticType } from '../types/static-type.ts';
import type { Checker } from '../checker.ts';
import { declaredByUser } from '../types/narrowing.ts';
import { shownType } from '../types/conversions.ts';
import { isAggregateQuery, isCountQuery, sobjectDescribe } from './soql.ts';

export function queryResult(ck: Checker, value: A.Expr): StaticType | undefined {
  if (value.kind === 'Sosl') return named('List', [named('List', [named('SObject')])]);
  if (value.kind !== 'Soql') return undefined;
  if (isCountQuery(value.query)) return named('Integer');
  if (isAggregateQuery(value.query)) return named('List', [named('AggregateResult')]);
  const d = sobjectDescribe(ck, value.query.from);
  return d ? named('List', [sobjectType(d)]) : UNKNOWN;
}

const itemOf = (t: Named, ...holders: string[]): StaticType | undefined => (t.args.length === 1 && holders.some((holder) => isNamed(t, holder)) ? t.args[0] : undefined);

const isRecord = (t: Named): boolean => !!t.sobject || isNamed(t, 'SObject') || isNamed(t, 'AggregateResult');

const holds = (t: StaticType, record: Named): boolean => t.kind !== 'named' || isNamed(t, record.name) || (isNamed(record, 'SObject') && isRecord(t)) || (!t.user && (isNamed(t, 'SObject') || isNamed(t, 'Object')));

const DYNAMIC_ROWS = named('List', [named('SObject')]) as Named;

const isNull = (ck: Checker, e: A.Expr): boolean => ck.types.get(e)?.kind === 'null';

export function queriedRows(ck: Checker, e: A.Expr): Named | undefined {
  if (e.kind === 'Conditional') return isNull(ck, e.else) ? queriedRows(ck, e.then) : isNull(ck, e.then) ? queriedRows(ck, e.else) : undefined;
  if (e.kind === 'Binary') {
    if (e.op !== '??') return undefined;
    const joined = coalescedRows(ck, e);
    if (!joined || joined === 'refused' || joined.kind !== 'named' || joined === ck.types.get(e.left) || joined === ck.types.get(e.right)) return undefined;
    return itemOf(joined, 'List') ? joined : undefined;
  }
  if (isDatabaseCall(ck, e, 'query') || isDatabaseCall(ck, e, 'querywithbinds')) return DYNAMIC_ROWS;
  const rows = e.kind === 'Soql' ? queryResult(ck, e) : undefined;
  return rows?.kind === 'named' && isNamed(rows, 'List') ? rows : undefined;
}

export function coalescedRows(ck: Checker, e: A.BinaryExpr): StaticType | 'refused' | undefined {
  const [left, right] = [queriedRows(ck, e.left), queriedRows(ck, e.right)];
  if (left) return besideRows(left, right ?? ck.types.get(e.right) ?? UNKNOWN, true);
  return right && besideRows(right, ck.types.get(e.left) ?? UNKNOWN, false);
}

function besideRows(rows: Named, other: StaticType, rowsFirst: boolean): StaticType | 'refused' {
  if (other.kind === 'null') return rows;
  if (other.kind !== 'named') return UNKNOWN;
  if (isNamed(other, 'Object')) return other;
  const record = rows.args[0] as Named;
  if (isRecord(other)) return holds(other, record) ? other : 'refused';
  const item = itemOf(other, 'List');
  if (item) return !holds(item, record) ? 'refused' : rowsFirst && !isNamed(item, 'Object') ? rows : other;
  const iterated = itemOf(other, 'Iterable');
  return iterated && ['SObject', 'Object', record.name].some((name) => isNamed(iterated, name)) ? other : 'refused';
}

export function storeRows(ck: Checker, value: A.Expr, to: StaticType) {
  if (value.kind === 'Binary' && to.kind === 'named' && isRecord(to) && queriedRows(ck, value)) ck.types.set(value, to);
}

export function rowsShown(ck: Checker, e: A.Expr): StaticType {
  return queriedRows(ck, e) ?? ck.types.get(e) ?? UNKNOWN;
}

export function soqlAssignment(ck: Checker, value: A.Expr, to: StaticType, loc: A.Loc, refusal: 'assignment' | 'conversion' = 'assignment') {
  const from = value.kind === 'Binary' ? queriedRows(ck, value) : queryResult(ck, value);
  if (!from || from.kind !== 'named' || to.kind !== 'named' || isNamed(to, 'Object')) return;
  const refuse = () => ck.report(`Illegal ${refusal} from ${shownType(ck, from)} to ${shownType(ck, to)}`, loc);
  if (isNamed(from, 'Integer')) {
    if (to.user || !NUMERIC_RANK.includes(to.name)) refuse();
    return;
  }
  const element = from.args[0] as Named;
  const wanted = itemOf(to, 'List', 'Iterable');
  if (value.kind === 'Sosl') {
    if (!wanted || (wanted.kind === 'named' && !isNamed(wanted, 'Object') && !itemOf(wanted, 'List'))) refuse();
    return;
  }
  if (wanted) {
    if (!holds(wanted, element)) refuse();
  } else if (to.args.length || !holds(to, element)) refuse();
  else storeRows(ck, value, to);
}

function loopProblem(ck: Checker, value: A.Expr, from: Named, variable: Named): string | undefined {
  if (isNamed(from, 'Integer')) return 'Loop must iterate over collection: Integer';
  const element = from.args[0] as Named;
  if (value.kind === 'Sosl') {
    const item = itemOf(variable, 'List');
    const taken = isNamed(variable, 'Object') || (item?.kind === 'named' && (!!item.sobject || ['SObject', 'Object', 'AggregateResult'].some((name) => isNamed(item, name))));
    return taken ? undefined : `Invalid loop variable type expected ${shownType(ck, element)} was ${shownType(ck, variable)}`;
  }
  const item = itemOf(variable, 'List');
  const record = (t: StaticType) => t.kind === 'named' && (isNamed(t, element.name) || isNamed(t, 'SObject'));
  return record(variable) || (item && record(item)) ? undefined : `Loop variable must be a generic SObject or List or a concrete SObject or List of: ${element.name}`;
}

const ITERATED = /^(list|set|iterable)$/i;
const UNITERATED = /^(map|iterator|object|sobject)$/i;

function takesItem(ck: Checker, element: Named, variable: Named): boolean {
  if (isNamed(variable, 'Object')) return true;
  const [held, wanted] = [itemOf(element, 'List'), itemOf(variable, 'List', 'Iterable')];
  if (held?.kind === 'named' && wanted?.kind === 'named') return takesItem(ck, held, wanted) || isNamed(wanted, 'SObject');
  if (element.sobject || isNamed(element, 'SObject')) return isNamed(variable, 'SObject') || (!!element.sobject && element.sobject.name === variable.sobject?.name);
  return !isNamed(element, 'Object') && !!variable.args.length === !!element.args.length && !variable.sobject && ck.assignable(element, variable) !== 'no';
}

function iteratedProblem(ck: Checker, from: Named, variable: StaticType): string | undefined {
  const name = bareName(from);
  const element = !from.user && ITERATED.test(name) && from.args.length === 1 ? from.args[0]! : undefined;
  if (!element) return !from.user && (isScalar(from) || !!from.sobject || UNITERATED.test(name)) ? `Loop must iterate over collection: ${shownType(ck, from)}` : undefined;
  if (element.kind !== 'named' || variable.kind !== 'named' || takesItem(ck, element, variable)) return undefined;
  return `Invalid loop variable type expected ${shownType(ck, element)} was ${shownType(ck, variable)}`;
}

function isDatabaseCall(ck: Checker, e: A.Expr, method: string): boolean {
  if (e.kind !== 'Call' || e.name.toLowerCase() !== method || !e.target) return false;
  const chosen = ck.choices.get(e);
  if (chosen && 'returnType' in chosen) return false;
  const { target } = e;
  const named = target.kind === 'Dot' && target.target.kind === 'Name' && target.target.name.toLowerCase() === 'system' ? target.name : target.kind === 'Name' ? target.name : '';
  return named.toLowerCase() === 'database';
}

function takesRecords(variable: Named): boolean {
  const item = itemOf(variable, 'List') ?? variable;
  return item.kind !== 'named' || !!item.sobject || isNamed(item, 'SObject') || isNamed(item, 'AggregateResult');
}

function isCoalescedIterable(ck: Checker, e: A.Expr): boolean {
  const joined = e.kind === 'Binary' && e.op === '??' ? coalescedRows(ck, e) : undefined;
  return !!joined && joined !== 'refused' && isNamed(joined, 'Iterable');
}

function holdsItsType(ck: Checker, e: A.Expr): boolean {
  if (e.kind === 'Cast' || e.kind === 'Conditional' || declaredByUser(ck, e) || isDatabaseCall(ck, e, 'querywithbinds') || isCoalescedIterable(ck, e)) return true;
  const decision = e.kind === 'Call' && e.name.toLowerCase() === 'getrecords' && e.target ? ck.types.get(e.target) : undefined;
  return !!decision && isNamed(decision, 'SObjectAccessDecision');
}

export function refuseLoop(ck: Checker, iterable: A.Expr, from: StaticType, variable: StaticType, loc: A.Loc) {
  const queried = queryResult(ck, iterable);
  if (!queried && variable.kind === 'named' && isDatabaseCall(ck, iterable, 'query')) {
    if (!takesRecords(variable)) ck.report('Loop variable must be a generic SObject or List or a concrete SObject or List.', loc);
    return;
  }
  const type = queried ?? (iterable.kind === 'Conditional' ? queryResult(ck, iterable.then) : undefined) ?? from;
  if (type.kind !== 'named' || (!queried && !holdsItsType(ck, iterable))) return;
  const problem = !queried ? iteratedProblem(ck, type, variable) : variable.kind === 'named' ? loopProblem(ck, iterable, type, variable) : undefined;
  if (problem) ck.report(problem, loc);
}
