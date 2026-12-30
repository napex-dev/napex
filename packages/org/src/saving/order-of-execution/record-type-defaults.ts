// Order of execution: a new record's record type, the insert the org refuses for it (of a flow also for a record type that is not the object's, flow-answers/265.json), and the picklist values that record type marks as default (cases dml/271, 343, 359).

import type { SaveHost } from '../save-host.ts';
import { findField, isId18, string, type ApexObject, type RecordType, type SObjectDescribe, type Value } from '@napex/apex-model';
import { type StoredFields } from '../../records/index.ts';
import { accessView } from '../../access/index.ts';
import { sobject } from './rows.ts';
import type { RowError } from './types.ts';

const ID_SHAPE = /^[0-9A-Za-z]{15}([0-9A-Za-z]{3})?$/;

export const ownRecordTypes = (d: SObjectDescribe): RecordType[] => (d.recordTypes ?? []).filter((r) => !r.master && r.active);
const assignedTypes = (d: SObjectDescribe): RecordType[] => ownRecordTypes(d).filter((r) => !r.unassigned && !r.unstated);
const isMasterId = (d: SObjectDescribe, id: string): boolean => (d.recordTypes ?? []).some((r) => r.master && r.id === id);

export function fillRecordType(host: SaveHost, described: SObjectDescribe, fields: StoredFields, planned?: Value): RecordType | null | undefined {
  const d = accessView(host.run, host.caller).recordTypes(described);
  const types = ownRecordTypes(d);
  const idField = findField(d, 'RecordTypeId');
  if (planned && idField) fields.set('recordtypeid', { name: idField.name, value: planned });
  const named = planned ?? fields.get('recordtypeid')?.value;
  if (named?.t === 'String' && named.v) return types.find((r) => r.id === named.v) ?? (isMasterId(d, named.v) ? null : undefined);
  if (!d.recordTypes) return undefined;
  const assigned = assignedTypes(d);
  const type = assigned.length === 1 ? assigned[0]! : assigned.find((r) => r.default);
  if (!type || !idField) return null;
  if (type.id) fields.set('recordtypeid', { name: idField.name, value: string(type.id) });
  return type;
}

export function fillMarkedDefaults(d: SObjectDescribe, fields: StoredFields, type: RecordType | null | undefined): void {
  for (const [picklist, value] of Object.entries(type?.picklistDefaults ?? {})) {
    const f = findField(d, picklist);
    if (f && !fields.has(f.name.toLowerCase())) fields.set(f.name.toLowerCase(), { name: f.name, value: string(value) });
  }
}

export function recordTypeRefusal(described: SObjectDescribe, record: ApexObject, usersView: (d: SObjectDescribe) => SObjectDescribe, ofFlow?: true): RowError | null {
  const slot = sobject(record).fields.get('recordtypeid');
  if (!slot || !ownRecordTypes(described).length) return null;
  const d = usersView(described);
  const id = slot.value?.t === 'String' ? slot.value.v : '';
  const label = findField(d, slot.name)?.label ?? slot.name;
  if (ofFlow && id.trim() && !ID_SHAPE.test(id)) return { code: 'MALFORMED_ID', message: `${label}: id value of incorrect type: ${id}`, fields: ['RecordTypeId'] };
  const foreign = ofFlow && isId18(id) && ownRecordTypes(d).every((r) => r.id && r.id !== id);
  if (id && !foreign && !isMasterId(d, id) && !ownRecordTypes(d).some((r) => r.unassigned && r.id === id)) return null;
  if (!id && !assignedTypes(d).length) return null;
  return { code: 'INVALID_CROSS_REFERENCE_KEY', message: `${label}: this ID value isn't valid for the user: ${id}`, fields: ['RecordTypeId'] };
}
