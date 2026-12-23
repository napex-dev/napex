// Order of execution: a new record's record type, the insert the org refuses for it, and the picklist values that record type marks as default (cases dml/271, 343, 359).

import { findField, string, type ApexObject, type RecordType, type SObjectDescribe, type Value } from '@napex/plugin-api';
import type { StoredFields } from '../record-store.ts';
import { sobject } from './rows.ts';
import type { RowError } from './types.ts';

const ownTypes = (d: SObjectDescribe): RecordType[] => (d.recordTypes ?? []).filter((r) => !r.master && r.active);
/** The ones the running user is assigned: an insert takes one of these, and leaving the record type empty is refused only when there is one (case dml/503). */
const assignedTypes = (d: SObjectDescribe): RecordType[] => ownTypes(d).filter((r) => !r.unassigned && !r.unstated);
const isMasterId = (d: SObjectDescribe, id: string): boolean => (d.recordTypes ?? []).some((r) => r.master && r.id === id);

/**
 * A record of an object with record types is saved with a record type: the one its RecordTypeId names (`planned`: the one its save plan gives it), else the only one
 * the object has, else the running user's default (the Admin profile of source marks one: case dml/343), which is put in `fields`. Without any it is Master: null,
 * which marks no defaults. A RecordTypeId that names no active record type the schema lists, or a schema without the object's record types, gives undefined: it is
 * not known, and is left to the checks.
 */
export function fillRecordType(d: SObjectDescribe, fields: StoredFields, planned?: Value): RecordType | null | undefined {
  const types = ownTypes(d);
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

/** A picklist the record leaves unset takes the value its record type marks default; one set to null stays null (case dml/271). */
export function fillMarkedDefaults(d: SObjectDescribe, fields: StoredFields, type: RecordType | null | undefined): void {
  for (const [picklist, value] of Object.entries(type?.picklistDefaults ?? {})) {
    const f = findField(d, picklist);
    if (f && !fields.has(f.name.toLowerCase())) fields.set(f.name.toLowerCase(), { name: f.name, value: string(value) });
  }
}

/**
 * The refusal of an insert whose RecordTypeId the running user cannot use, before any trigger runs: null on an object with a record type assigned to the
 * user, Master, or a record type that is not assigned (cases dml/359, 360, 362, 503).
 */
export function recordTypeRefusal(d: SObjectDescribe, record: ApexObject): RowError | null {
  const slot = sobject(record).fields.get('recordtypeid');
  if (!slot || !ownTypes(d).length) return null;
  const id = slot.value?.t === 'String' ? slot.value.v : '';
  if (id && !isMasterId(d, id) && !ownTypes(d).some((r) => r.unassigned && r.id === id)) return null;
  if (!id && !assignedTypes(d).length) return null;
  return { code: 'INVALID_CROSS_REFERENCE_KEY', message: `${findField(d, slot.name)?.label ?? slot.name}: this ID value isn't valid for the user: ${id}`, fields: ['RecordTypeId'] };
}
