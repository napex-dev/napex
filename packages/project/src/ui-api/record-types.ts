// An object's record types as the UI API names them: the Id of Master, the user's default, and which the user may choose.

import type { RecordType, SObjectDescribe } from '@napex/plugin-api';
import type { Json } from '../live-org.ts';
import type { Ui } from './context.ts';

/** The Id the UI API gives the Master record type. */
export const MASTER_ID = '012000000000000AAA';

export const idOfType = (rt: RecordType): string => (rt.master ? MASTER_ID : rt.id!);

export const ownTypes = (d: SObjectDescribe): RecordType[] => (d.recordTypes ?? []).filter((r) => !r.master && r.active);

export interface UserRecordType {
  type: RecordType | undefined;
  id: string;
  name: string;
  master: boolean;
  available: boolean;
  isDefault: boolean;
}

/**
 * The record types as the user gets them. The user's profile in source says which are visible and which is the default;
 * without that, every active one counts as visible. Record types a permission set adds are not read.
 */
export function recordTypesOf(ui: Ui, d: SObjectDescribe): UserRecordType[] {
  const own = ownTypes(d);
  const visibility = own.length ? ui.layouts.recordTypeVisibility(ui, d.name) : undefined;
  if (own.length && !visibility && ui.access.profile()?.name !== 'System Administrator') ui.warn(`the source does not say which record types of ${d.name} the user's profile may use: every active one is given`);
  const seen = own.map((type) => {
    const said = visibility?.get(type.developerName.toLowerCase());
    return { type, id: type.id!, name: type.name, master: false, available: said ? said.visible : !visibility, isDefault: said ? said.isDefault : !visibility && !!type.default };
  });
  if (seen.length && !seen.some((t) => t.isDefault)) {
    const only = seen.filter((t) => t.available);
    if (only.length === 1) only[0]!.isDefault = true;
  }
  const none = !seen.some((t) => t.isDefault);
  const master = d.recordTypes?.find((r) => r.master);
  return [...seen, { type: master, id: MASTER_ID, name: 'Master', master: true, available: !seen.some((t) => t.available), isDefault: none }];
}

export const defaultRecordTypeId = (ui: Ui, d: SObjectDescribe): string => recordTypesOf(ui, d).find((t) => t.isDefault)!.id;

export function recordTypeInfo(t: UserRecordType): Json {
  return { available: t.available, defaultRecordTypeMapping: t.isDefault, master: t.master, name: t.name, recordTypeId: t.id };
}
