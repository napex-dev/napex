// Checker: DML — the operands each statement takes, the objects that refuse an operation, the field an upsert matches on and what a merge merges (case compile/300).

import type * as A from '@napex/apex-parser';
import { formatStatic, isNamed, named, type Named, type StaticType } from '../types/static-type.ts';
import { findField, isPlatformEvent, type DmlOperation, type SObjectDescribe } from '@napex/apex-model';
import type { Checker, Ctx } from '../checker.ts';
import { declaredByUser } from '../types/narrowing.ts';
import { queryResult } from './results.ts';
import { shownType } from '../types/conversions.ts';
import { sobjectDescribe } from './soql.ts';

const DATABASE_OPS = new Set(['insert', 'update', 'upsert', 'delete', 'undelete']);

const WRITTEN = new Set<A.Expr['kind']>(['Literal', 'Cast', 'New', 'Soql', 'Sosl']);

const listItem = (t: StaticType): StaticType | undefined => (t.kind === 'named' && !t.user && t.args.length === 1 && /^list$/i.test(t.name) ? t.args[0] : undefined);

const isRecord = (t: StaticType): t is Named => t.kind === 'named' && !t.user && (!!t.sobject || isNamed(t, 'SObject') || isNamed(t, 'AggregateResult'));

const describeOf = (ck: Checker, t: Named): SObjectDescribe | undefined => t.sobject ?? (isNamed(t, 'SObject') ? undefined : sobjectDescribe(ck, t.name));

const refusesOperation = (d: SObjectDescribe | undefined, op: DmlOperation): boolean => !!d && (d.name.toLowerCase().endsWith('__mdt') || !!d.refusedDml?.includes(op));

const titled = (op: string): string => `${op[0]!.toUpperCase()}${op.slice(1)}`;

function refuseOperation(ck: Checker, op: DmlOperation, value: StaticType, loc: A.Loc) {
  const record = listItem(value) ?? value;
  if (isRecord(record) && refusesOperation(describeOf(ck, record), op)) ck.report(`DML operation ${titled(op)} not allowed on ${formatStatic(value)}`, loc);
}

export function checkDatabaseCall(ck: Checker, name: string, value: StaticType, loc: A.Loc) {
  const record = listItem(value) ?? value;
  if (isRecord(record) && describeOf(ck, record)?.name.toLowerCase().endsWith('__mdt')) refuseOperation(ck, name.toLowerCase() as DmlOperation, value, loc);
}

export function isDatabaseDmlCall(name: string): boolean {
  return DATABASE_OPS.has(name.toLowerCase());
}

const operandType = (ck: Checker, value: A.Expr, ctx: Ctx): StaticType => {
  const type = ck.expr(value, ctx);
  return queryResult(ck, value) ?? type;
};

const guessed = (ck: Checker, value: A.Expr, t: Named): boolean => (isNamed(t, 'Object') || t.args.some((a) => isNamed(a, 'Object'))) && !WRITTEN.has(value.kind) && !declaredByUser(ck, value);

function refusesOperand(ck: Checker, value: A.Expr, t: StaticType, loc: A.Loc): boolean {
  if (t.kind === 'unknown') return true;
  const operand = listItem(t) ?? t;
  if (t.kind === 'named' && (isRecord(operand) || operand.kind === 'unknown')) return false;
  if (t.kind !== 'named' || !guessed(ck, value, t)) ck.report(`DML requires SObject or SObject list type: ${shownType(ck, t)}`, loc);
  return true;
}

const written = (field: string): string[] => field.split('.').filter((part) => !/^(schema|fields|sobjecttype)$/i.test(part));

function upsertFieldProblem(ck: Checker, record: Named, field: string): string | undefined {
  const own = describeOf(ck, record);
  if (!own) return 'Upsert with a field specification requires a concrete SObject type';
  const path = written(field);
  const name = path.at(-1)!;
  if (name.toLowerCase() === 'id' || own.partial) return undefined;
  const object = path.length > 1 ? sobjectDescribe(ck, path.at(-2)!) : own;
  const matched = object?.name === own.name ? findField(own, name) : undefined;
  return matched && (matched.externalId || matched.idLookup) ? undefined : `Invalid field for upsert, must be an External Id custom or standard indexed field: ${field}`;
}

const DUPLICATE_KEYS = new Set(['id', 'string']);

function mergeProblem(ck: Checker, master: StaticType, others: StaticType): string | undefined {
  if (master.kind !== 'named') return undefined;
  const record = isRecord(master) ? describeOf(ck, master) : undefined;
  if (!record) return `Merge requires a concrete SObject type: ${shownType(ck, master)}`;
  if (record.describeFacts && !record.describeFacts.flags.includes('mergeable')) return `Specified type ${record.name} cannot be merged`;
  const duplicate = listItem(others) ?? others;
  if (duplicate.kind !== 'named') return undefined;
  const same = !!duplicate.sobject && duplicate.sobject.name === record.name;
  return same || (!duplicate.user && !duplicate.args.length && DUPLICATE_KEYS.has(duplicate.name.toLowerCase())) ? undefined : 'Invalid type for duplicate records';
}

export function checkDml(ck: Checker, s: A.DmlStmt, ctx: Ctx) {
  const value = operandType(ck, s.value, ctx);
  const others = s.others && operandType(ck, s.others, ctx);
  if (s.op === 'merge') {
    const problem = mergeProblem(ck, value, others ?? named('Id'));
    if (problem) ck.report(problem, s.loc);
    return;
  }
  if (refusesOperand(ck, s.value, value, s.loc)) return;
  const record = (listItem(value) ?? value) as StaticType;
  const problem = s.field && isRecord(record) ? upsertFieldProblem(ck, record, s.field) : undefined;
  if (problem) ck.report(problem, s.loc);
  else refuseOperation(ck, s.op, value, s.loc);
}

function sobjectBehind(t: StaticType): SObjectDescribe | undefined {
  if (t.kind !== 'named') return undefined;
  if (t.sobject) return t.sobject;
  return t.name === 'List' && t.args.length === 1 ? sobjectBehind(t.args[0]!) : undefined;
}

export function checkEventPublish(ck: Checker, arg: StaticType, loc: A.Loc) {
  const d = sobjectBehind(arg);
  if (d?.keyPrefix && !d.keyPrefix.startsWith('e0') && !isPlatformEvent(d)) ck.report('Argument must be a Platform Event sObject type.', loc);
}

export function checkUpsertField(ck: Checker, field: A.Expr, loc: A.Loc) {
  if (field.kind !== 'Dot' || field.target.kind !== 'Name') return;
  const d = sobjectDescribe(ck, field.target.name);
  const f = d && !d.partial ? findField(d, field.name) : undefined;
  if (f && !f.externalId && !f.idLookup) ck.report(`Invalid field for upsert, must be an External Id custom or standard indexed field: ${f.name}`, loc);
}
