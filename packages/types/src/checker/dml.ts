// Checker: DML on custom metadata — the compile error for a `__mdt` record or list in a DML statement or Database call.

import type * as A from '@napex/parser';
import { formatStatic, type StaticType } from '../static-type.ts';
import { findField, isPlatformEvent, type SObjectDescribe } from '@napex/plugin-api';
import type { Checker } from '../checker.ts';
import { sobjectDescribe } from './soql.ts';

const DATABASE_OPS = new Set(['insert', 'update', 'upsert', 'delete', 'undelete']);

/** Whether the static type is a custom metadata record, or a list of them. */
function isCustomMetadataType(t: StaticType): boolean {
  if (t.kind !== 'named') return false;
  if (t.sobject) return t.sobject.name.toLowerCase().endsWith('__mdt');
  return t.name === 'List' && t.args.length === 1 && isCustomMetadataType(t.args[0]!);
}

/** `insert rec;` and `Database.insert(rec, ...)` on a `__mdt` type do not compile (cases metadata/018-024). */
export function checkCustomMetadataDml(ck: Checker, op: string, value: StaticType, loc: A.Loc) {
  if (!isCustomMetadataType(value)) return;
  ck.report(`DML operation ${op[0]!.toUpperCase()}${op.slice(1)} not allowed on ${formatStatic(value)}`, loc);
}

export function isDatabaseDmlCall(name: string): boolean {
  return DATABASE_OPS.has(name.toLowerCase());
}

/** The SObject behind a static type, or the one behind a list of it. */
function sobjectBehind(t: StaticType): SObjectDescribe | undefined {
  if (t.kind !== 'named') return undefined;
  if (t.sobject) return t.sobject;
  return t.name === 'List' && t.args.length === 1 ? sobjectBehind(t.args[0]!) : undefined;
}

/**
 * `EventBus.publish(record)` of a record that is no platform event does not compile (case events/005). Only an object with a key
 * prefix other than a custom event's `e0x` counts, unless the schema lists it as a standard platform event (FlowOrchestrationEvent: a ReplayId and
 * an EventUuid, no Id; case dml/264): which other types are events is not known.
 */
export function checkEventPublish(ck: Checker, arg: StaticType, loc: A.Loc) {
  const d = sobjectBehind(arg);
  if (d?.keyPrefix && !d.keyPrefix.startsWith('e0') && !isPlatformEvent(d)) ck.report('Argument must be a Platform Event sObject type.', loc);
}

/**
 * `Database.upsert(records, Obj.Field, ...)` matches on a field the org indexes: an external Id, or a standard field such as Id
 * and the Name of a custom object. Any other field does not compile (cases dml/136, 137).
 */
export function checkUpsertField(ck: Checker, field: A.Expr, loc: A.Loc) {
  if (field.kind !== 'Dot' || field.target.kind !== 'Name') return;
  const d = sobjectDescribe(ck, field.target.name);
  const f = d && !d.partial ? findField(d, field.name) : undefined;
  if (f && !f.externalId && !f.idLookup) ck.report(`Invalid field for upsert, must be an External Id custom or standard indexed field: ${f.name}`, loc);
}
