// What a save from Apex checks of the running user's permissions before the order of execution runs: the object (read, then the verb), another user's record, the record's sharing and the fields the row sets (cases tests/Tst_FieldAccess, Tst_UserModeAccess, tests/Tst_Sharing, tests/Tst_UpsertMixedUserMode, tests/Tst_UndeleteShapesUserMode, docs/explanation/design/access.md).

import { ApexException, NotImplementedError, findField, javaHashOrder, sameId, sobjectOf, type ApexObject, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import { sameValue } from '@napex/apex-values';
import { runningUserId, type OrgRun, type StoredRecord } from '../../records/index.ts';
import type { ObjectOp } from './object-and-field-access.ts';
import type { Caller } from '../access-mode.ts';
import { ownedBefore } from '../sharing/former-owners.ts';
import { flag, type Held } from './held-sets.ts';
import { modelOf, type Visibility } from '../sharing/sharing.ts';
import { FILE_NO_ACCESS, isFile, isFileLink } from '../sharing/files.ts';

type SaveVerb = 'insert' | 'update' | 'upsert' | 'delete' | 'undelete';
type RowVerb = Exclude<SaveVerb, 'upsert'>;

export interface Refusal {
  code: string;
  message: string;
  fields: string[];
  thrown?: { type: string; message: string };
  namesRow?: true;
}

export interface Upserting {
  rows: ApexObject[];
  asSObjects?: true;
  matchOn?: { sobject: string; field: string };
}

export interface Saving {
  verb: SaveVerb;
  allOrNone: boolean;
  byId?: boolean;
  upsert?: Upserting;
}

export interface Checking {
  run: OrgRun;
  caller: Caller;
  mine(): Held;
  canObject(d: SObjectDescribe, op: ObjectOp): boolean;
  canField(d: SObjectDescribe, f: FieldDescribe, op: 'read' | 'edit'): boolean;
}

const OP = { insert: 'create', update: 'edit', delete: 'delete', undelete: 'delete' } as const;

const isDefault = (f: FieldDescribe, value: Value): boolean => value?.v === (f.defaultValue ?? (f.type === 'boolean' ? false : undefined));

export const idOf = (row: ApexObject): string => String(sobjectOf(row)!.fields.get('id')?.value?.v ?? '');

const rowVerbOf = (row: ApexObject, verb: SaveVerb): RowVerb => (verb === 'upsert' ? (sobjectOf(row)!.fields.get('id')?.value ? 'update' : 'insert') : verb);

const crossReference = (id: string): Refusal => ({ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: `insufficient access rights on cross-reference id: ${id.slice(0, 15)}`, fields: [] });

function lockedFields({ run, caller, canObject, canField }: Checking, row: ApexObject, verb: RowVerb, upsert?: Upserting): string[] {
  const s = sobjectOf(row)!;
  const stored = verb === 'insert' ? undefined : run.store.records.get(idOf(row));
  const out: string[] = [];
  for (const slot of s.fields.values()) {
    const f = findField(s.describe, slot.name);
    if (!f || f.name.toLowerCase() === 'id' || !(verb === 'insert' ? f.createable : f.updateable)) continue;
    if (verb === 'insert' ? (upsert ? slot.value === null && f.type === 'reference' : slot.value === null || isDefault(f, slot.value)) : stored && s.queried?.has(f.name.toLowerCase()) && sameValue(caller, stored.fields.get(f.name.toLowerCase())?.value ?? null, slot.value) && (slot.value === null || canObject(s.describe, 'read'))) continue;
    if (!canField(s.describe, f, 'edit')) out.push(f.name);
  }
  return upsert?.asSObjects ? javaHashOrder(out, 2) : out;
}

function changesOwner(row: ApexObject, held: StoredRecord): boolean {
  const owner = sobjectOf(row)!.fields.get('ownerid')?.value;
  const was = held.fields.get('ownerid')?.value;
  return owner?.t === 'String' && was?.t === 'String' && !sameId(owner.v, was.v);
}

const queriedFirst = ({ rows, asSObjects, matchOn }: Upserting): SObjectDescribe | undefined => {
  const first = asSObjects && !matchOn ? sobjectOf(rows[0]!) : undefined;
  return first?.queried ? first.describe : undefined;
};

function refusedVerb({ canObject, caller }: Checking, d: SObjectDescribe, verb: RowVerb, { upsert, allOrNone }: Saving): RowVerb {
  if (allOrNone || verb !== 'update' || !upsert?.rows.some((r) => sobjectOf(r)?.describe === d && rowVerbOf(r, 'upsert') === 'insert')) return verb;
  if (canObject(d, 'create')) throw new NotImplementedError(`a partial upsert of new and existing ${d.name} records by a user who may create them and not edit them`, caller.loc);
  return 'insert';
}

function objectRefusal(checking: Checking, d: SObjectDescribe, verb: RowVerb, saving: Saving): Refusal | undefined {
  const { byId, upsert } = saving;
  const { canObject } = checking;
  if (!canObject(d, 'read')) {
    const message = upsert && queriedFirst(upsert) === d ? 'Do not have access to unspecified entity' : `Access to entity '${d.name}' denied`;
    if (verb === 'undelete' && byId) return { code: 'INVALID_ID_FIELD', message: 'invalid record id', fields: [] };
    return { code: verb === 'delete' || verb === 'undelete' ? `${verb.toUpperCase()}_FAILED` : 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message, fields: [], thrown: { type: 'System.SecurityException', message }, namesRow: true };
  }
  if (canObject(d, OP[verb])) return undefined;
  if (verb === 'undelete') return { code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: 'Entity type is not undeletable', fields: [], namesRow: true };
  const refused = refusedVerb(checking, d, verb, saving);
  const message = `DML operation ${refused.toUpperCase()} not allowed on ${d.name}`;
  return { code: upsert ? 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY' : `${verb.toUpperCase()}_FAILED`, message, fields: [], thrown: { type: 'System.TypeException', message }, namesRow: true };
}

function otherUserRefusal({ run, caller, mine }: Checking, d: SObjectDescribe, verb: RowVerb, id: string): Refusal | undefined {
  if (d.name !== 'User' || verb !== 'update' || id.slice(0, 15) === runningUserId(run).slice(0, 15)) return undefined;
  const held = mine().rows;
  if (held.some((s) => flag(s, 'PermissionsModifyAllData'))) return undefined;
  if (held.some((s) => flag(s, 'PermissionsManageUsers') || flag(s, 'PermissionsManageInternalUsers'))) throw new NotImplementedError('an update of another user by a user who manages users', caller.loc);
  return crossReference(id);
}

function fileUpdateRefusal(records: Visibility, d: SObjectDescribe, held: StoredRecord, id: string, permissions: boolean): Refusal {
  if (records.may(d, held, 'read') || (d.name === 'ContentVersion' && !permissions)) return { code: 'INSUFFICIENT_ACCESS_OR_READONLY', message: FILE_NO_ACCESS, fields: [] };
  return crossReference(id);
}

function recordRefusal({ run }: Checking, records: Visibility, row: ApexObject, verb: RowVerb, id: string, permissions: boolean): Refusal | undefined {
  const d = sobjectOf(row)!.describe;
  const held = id ? run.store.records.get(id) : undefined;
  if (!held || (isFileLink(d) && verb !== 'undelete')) return undefined;
  if (verb === 'update' && isFile(d) && !records.may(d, held, 'edit')) return fileUpdateRefusal(records, d, held, id, permissions);
  if (verb === 'update' && (!records.may(d, held, 'edit') || (changesOwner(row, held) && records.refusesTransfer(d, held)))) return crossReference(id);
  const refused = { code: 'INSUFFICIENT_ACCESS_OR_READONLY', message: 'insufficient access rights on object id', fields: [] };
  const formerCaseOwner = () => d.name === 'Case' && modelOf(d) === 'ReadWriteTransfer' && ownedBefore(run, id, runningUserId(run));
  if (verb === 'delete' && !records.may(d, held, 'delete') && !formerCaseOwner()) return refused;
  if (verb === 'undelete' && held.deleted && !records.may(d, held, 'undelete')) return { ...refused, namesRow: true };
  return undefined;
}

function fieldRefusal(checking: Checking, row: ApexObject, verb: RowVerb, upsert?: Upserting): Refusal | undefined {
  if (verb === 'delete' || verb === 'undelete') return undefined;
  const locked = lockedFields(checking, row, verb, upsert);
  if (!locked.length) return undefined;
  const message = `Operation failed due to fields being inaccessible on Sobject ${sobjectOf(row)!.describe.name}, check errors on Exception or Result! `;
  return { code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: `${message} fieldNames: ${locked.join(',')}`, fields: locked, thrown: { type: 'System.DmlException', message }, namesRow: true };
}

export function saveCheckOf(checking: Checking, saving: Saving, permissions: boolean, records: Visibility | null): ((row: ApexObject) => Refusal | undefined) | undefined {
  const { verb, upsert } = saving;
  if (!permissions && !records) return undefined;
  return (row) => {
    const s = sobjectOf(row);
    if (!s) return undefined;
    const d = s.describe;
    const rowVerb = rowVerbOf(row, verb);
    const id = idOf(row);
    return (
      (permissions ? (objectRefusal(checking, d, rowVerb, saving) ?? otherUserRefusal(checking, d, rowVerb, id)) : undefined) ??
      (records ? recordRefusal(checking, records, row, rowVerb, id, permissions) : undefined) ??
      (permissions ? fieldRefusal(checking, row, rowVerb, upsert) : undefined)
    );
  };
}

function matchFieldRefusal({ canField }: Checking, { rows, matchOn }: Upserting): void {
  for (const row of rows) {
    const d = sobjectOf(row)!.describe;
    const f = matchOn && d.name.toLowerCase() === matchOn.sobject.toLowerCase() ? findField(d, matchOn.field) : undefined;
    if (f && f.name.toLowerCase() !== 'id' && !canField(d, f, 'read')) throw new ApexException('System.SObjectException', `Field ${d.name}.${f.name} is inaccessible in this context`);
  }
}

export function fieldsAheadOf(checking: Checking, permissions: boolean, records: Visibility | null, upsert: Upserting, allOrNone: boolean): { index: number; refusal: Refusal } | undefined {
  const rows = upsert.rows.filter((row) => sobjectOf(row));
  if (!permissions || !rows.length) return undefined;
  const unreadable = rows.filter((row) => !checking.canObject(sobjectOf(row)!.describe, 'read'));
  const fieldsFirst = upsert.asSObjects && !upsert.matchOn;
  if (unreadable.length && !fieldsFirst) return undefined;
  matchFieldRefusal(checking, upsert);
  const first = queriedFirst(upsert);
  if (!allOrNone || (first && !checking.canObject(first, 'read'))) return undefined;
  for (const [index, row] of upsert.rows.entries()) {
    const refusal = sobjectOf(row) && fieldRefusal(checking, row, rowVerbOf(row, 'upsert'), upsert);
    if (!refusal) continue;
    const refusedForUserOrRecord = rows.some((r) => {
      const verb = rowVerbOf(r, 'upsert');
      return otherUserRefusal(checking, sobjectOf(r)!.describe, verb, idOf(r)) ?? (records ? recordRefusal(checking, records, r, verb, idOf(r), permissions) : undefined);
    });
    if (refusedForUserOrRecord) throw new NotImplementedError('an upsert with a record the user may not change and a field the user cannot edit', checking.caller.loc);
    return { index, refusal };
  }
  return undefined;
}
