// An object's record types as the UI API names them: the Id of Master, the user's default, and which the user may choose.

import type { RecordType, SObjectDescribe } from '@napex/apex-model';
import { ownRecordTypes } from '@napex/org/saving';
import type { Json } from '../shapes.ts';
import { gap, type Ui } from '../context.ts';

const MASTER_ID = '012000000000000AAA';

const WITHOUT_RECORD_TYPES = new Set(['User', 'Group', 'Name', 'Note', 'OpportunityContactRole', 'Profile']);

export function untypedRecordTypeId(ui: Ui, d: SObjectDescribe): string | null {
  const listed = ui.ctx.sobject('RecordType')?.fields.find((f) => f.name === 'SobjectType')?.picklist;
  if (d.name.endsWith('__c') || listed?.some((p) => p.value === d.name)) return MASTER_ID;
  if (WITHOUT_RECORD_TYPES.has(d.name)) return null;
  return gap(ui, `the record type a ${d.name} record is answered with`);
}

export interface UserRecordType {
  type: RecordType | undefined;
  id: string;
  name: string;
  master: boolean;
  available: boolean;
  isDefault: boolean;
}

export function recordTypesOf(ui: Ui, described: SObjectDescribe): UserRecordType[] {
  const d = ui.access.recordTypes(described);
  const own = ownRecordTypes(d).map((type) => ({ type, id: type.id!, name: type.name, master: false, available: !type.unassigned, isDefault: !!type.default }));
  const master = d.recordTypes?.find((r) => r.master);
  const isDefault = !master || !!master.default;
  return [...own, { type: master, id: MASTER_ID, name: 'Master', master: true, available: isDefault, isDefault }];
}

export const defaultRecordTypeId = (ui: Ui, d: SObjectDescribe): string => recordTypesOf(ui, d).find((t) => t.isDefault)!.id;

export function recordTypeInfo(t: UserRecordType): Json {
  return { available: t.available, defaultRecordTypeMapping: t.isDefault, master: t.master, name: t.name, recordTypeId: t.id };
}
