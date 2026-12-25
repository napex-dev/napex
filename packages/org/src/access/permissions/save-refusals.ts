// What a save from Apex checks of the running user's permissions before the order of execution runs: the object (read, then the verb), another user's record, the record's sharing and the fields the row sets (cases tests/Tst_FieldAccess, Tst_UserModeAccess, tests/Tst_Sharing, docs/explanation/design/access.md).

import { NotImplementedError, findField, sameId, sobjectOf, type ApexObject, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import { sameValue } from '@napex/apex-values';
import { runningUserId, type OrgRun, type StoredRecord } from '../../records/index.ts';
import type { ObjectOp } from './object-and-field-access.ts';
import type { Caller } from '../access-mode.ts';
import { ownedBefore } from '../sharing/former-owners.ts';
import { flag, type Held } from './held-sets.ts';
import { modelOf, type Visibility } from '../sharing/sharing.ts';

export type SaveVerb = 'insert' | 'update' | 'upsert' | 'delete' | 'undelete';
type RowVerb = Exclude<SaveVerb, 'upsert'>;

export interface Refusal {
  code: string;
  message: string;
  fields: string[];
  thrown?: { type: string; message: string };
}

export interface Checking {
  run: OrgRun;
  caller: Caller;
  mine(): Held;
  canObject(d: SObjectDescribe, op: ObjectOp): boolean;
  canField(d: SObjectDescribe, f: FieldDescribe, op: 'edit'): boolean;
}

const OP = { insert: 'create', update: 'edit', delete: 'delete', undelete: 'delete' } as const;

const isDefault = (f: FieldDescribe, value: Value): boolean => value?.v === (f.defaultValue ?? (f.type === 'boolean' ? false : undefined));

const idOf = (row: ApexObject): string => String(sobjectOf(row)!.fields.get('id')?.value?.v ?? '');

const crossReference = (id: string): Refusal => ({ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: `insufficient access rights on cross-reference id: ${id.slice(0, 15)}`, fields: [] });

function lockedFields({ run, caller, canField }: Checking, row: ApexObject, verb: RowVerb): string[] {
  const s = sobjectOf(row)!;
  const stored = verb === 'insert' ? undefined : run.store.records.get(idOf(row));
  const out: string[] = [];
  for (const slot of s.fields.values()) {
    const f = findField(s.describe, slot.name);
    if (!f || f.name.toLowerCase() === 'id' || !(verb === 'insert' ? f.createable : f.updateable)) continue;
    if (verb === 'insert' ? slot.value === null || isDefault(f, slot.value) : stored && s.queried?.has(f.name.toLowerCase()) && sameValue(caller, stored.fields.get(f.name.toLowerCase())?.value ?? null, slot.value)) continue;
    if (!canField(s.describe, f, 'edit')) out.push(f.name);
  }
  return out;
}

function changesOwner(row: ApexObject, held: StoredRecord): boolean {
  const owner = sobjectOf(row)!.fields.get('ownerid')?.value;
  const was = held.fields.get('ownerid')?.value;
  return owner?.t === 'String' && was?.t === 'String' && !sameId(owner.v, was.v);
}

function objectRefusal({ canObject }: Checking, d: SObjectDescribe, verb: RowVerb): Refusal | undefined {
  if (!canObject(d, 'read')) {
    const message = `Access to entity '${d.name}' denied`;
    if (verb === 'undelete') return { code: 'INVALID_ID_FIELD', message: 'invalid record id', fields: [], thrown: { type: 'System.SecurityException', message } };
    return { code: verb === 'delete' ? 'DELETE_FAILED' : 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message, fields: [], thrown: { type: 'System.SecurityException', message } };
  }
  if (canObject(d, OP[verb])) return undefined;
  if (verb === 'undelete') return { code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: 'Entity type is not undeletable', fields: [] };
  const message = `DML operation ${verb.toUpperCase()} not allowed on ${d.name}`;
  return { code: `${verb.toUpperCase()}_FAILED`, message, fields: [], thrown: { type: 'System.TypeException', message } };
}

function otherUserRefusal({ run, caller, mine }: Checking, d: SObjectDescribe, verb: RowVerb, id: string): Refusal | undefined {
  if (d.name !== 'User' || verb !== 'update' || id.slice(0, 15) === runningUserId(run).slice(0, 15)) return undefined;
  const held = mine().rows;
  if (held.some((s) => flag(s, 'PermissionsModifyAllData'))) return undefined;
  if (held.some((s) => flag(s, 'PermissionsManageUsers') || flag(s, 'PermissionsManageInternalUsers'))) throw new NotImplementedError('an update of another user by a user who manages users', caller.loc);
  return crossReference(id);
}

function recordRefusal({ run }: Checking, records: Visibility, row: ApexObject, verb: RowVerb, id: string): Refusal | undefined {
  const d = sobjectOf(row)!.describe;
  const held = id ? run.store.records.get(id) : undefined;
  if (!held) return undefined;
  if (verb === 'update' && (!records.may(d, held, 'edit') || (changesOwner(row, held) && records.refusesTransfer(d, held)))) return crossReference(id);
  const refused = { code: 'INSUFFICIENT_ACCESS_OR_READONLY', message: 'insufficient access rights on object id', fields: [] };
  const formerCaseOwner = () => d.name === 'Case' && modelOf(d) === 'ReadWriteTransfer' && ownedBefore(run, id, runningUserId(run));
  if (verb === 'delete' && !records.may(d, held, 'delete') && !formerCaseOwner()) return refused;
  if (verb === 'undelete' && held.deleted && !records.may(d, held, 'undelete')) return refused;
  return undefined;
}

function fieldRefusal(checking: Checking, row: ApexObject, verb: RowVerb): Refusal | undefined {
  if (verb === 'delete' || verb === 'undelete') return undefined;
  const locked = lockedFields(checking, row, verb);
  if (!locked.length) return undefined;
  const message = `Operation failed due to fields being inaccessible on Sobject ${sobjectOf(row)!.describe.name}, check errors on Exception or Result! `;
  return { code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: `${message} fieldNames: ${locked.join(',')}`, fields: locked, thrown: { type: 'System.DmlException', message } };
}

export function saveCheckOf(checking: Checking, verb: SaveVerb, permissions: boolean, records: Visibility | null): ((row: ApexObject) => Refusal | undefined) | undefined {
  if (!permissions && !records) return undefined;
  return (row) => {
    const s = sobjectOf(row);
    if (!s) return undefined;
    const d = s.describe;
    const rowVerb = verb === 'upsert' ? (s.fields.get('id')?.value ? 'update' : 'insert') : verb;
    const id = idOf(row);
    return (
      (permissions ? (objectRefusal(checking, d, rowVerb) ?? otherUserRefusal(checking, d, rowVerb, id)) : undefined) ??
      (records ? recordRefusal(checking, records, row, rowVerb, id) : undefined) ??
      (permissions ? fieldRefusal(checking, row, rowVerb) : undefined)
    );
  };
}
