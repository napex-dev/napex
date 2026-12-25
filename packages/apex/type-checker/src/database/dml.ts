// Checker: DML on custom metadata — the compile error for a `__mdt` record or list in a DML statement or Database call.

import type * as A from '@napex/apex-parser';
import { formatStatic, type StaticType } from '../types/static-type.ts';
import { findField, isPlatformEvent, type SObjectDescribe } from '@napex/apex-model';
import type { Checker } from '../checker.ts';
import { sobjectDescribe } from './soql.ts';

const DATABASE_OPS = new Set(['insert', 'update', 'upsert', 'delete', 'undelete']);

function isCustomMetadataType(t: StaticType): boolean {
  if (t.kind !== 'named') return false;
  if (t.sobject) return t.sobject.name.toLowerCase().endsWith('__mdt');
  return t.name === 'List' && t.args.length === 1 && isCustomMetadataType(t.args[0]!);
}

export function checkCustomMetadataDml(ck: Checker, op: string, value: StaticType, loc: A.Loc) {
  if (!isCustomMetadataType(value)) return;
  ck.report(`DML operation ${op[0]!.toUpperCase()}${op.slice(1)} not allowed on ${formatStatic(value)}`, loc);
}

export function isDatabaseDmlCall(name: string): boolean {
  return DATABASE_OPS.has(name.toLowerCase());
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
