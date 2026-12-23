// What a save from Apex checks of the running user's permissions before the order of execution runs: the object (read, then the verb) and the fields it sets (cases tests/Tst_FieldAccess, Tst_UserModeAccess, docs/explanation/design/access.md). System mode checks none.

import { ApexException, findField, sobjectOf, type ApexObject, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { systemByVersion } from './access-mode.ts';
import { accessView, type AccessView, type ObjectOp, type RecordAccess } from './access-view.ts';
import { sameValue } from './collections-store.ts';
import { dmlException, save, type DmlRow, type RowError, type RowResult, type SaveRequest } from './order-of-execution/index.ts';
import { orgStore } from './org-store.ts';

const OP: Record<string, ObjectOp | undefined> = { insert: 'create', update: 'edit', delete: 'delete' };

const isDefault = (f: FieldDescribe, value: Value): boolean => value?.v === (f.defaultValue ?? (f.type === 'boolean' ? false : undefined));

/** The fields a row sets that the user may not edit. */
function lockedFields(ctx: NativeContext, access: AccessView, row: ApexObject, verb: string): string[] {
  const s = sobjectOf(row)!;
  const stored = verb === 'insert' ? undefined : orgStore(ctx).records.get(String(s.fields.get('id')?.value?.v ?? ''));
  const out: string[] = [];
  for (const slot of s.fields.values()) {
    const f = findField(s.describe, slot.name);
    // A field the org never writes (a formula, an autonumber) has no permission to refuse.
    if (!f || f.name.toLowerCase() === 'id' || !(verb === 'insert' ? f.createable : f.updateable)) continue;
    // A field set to a value is checked, even if the row holds it already; one the record got from a query and left alone is not.
    // An insert leaves a null and a default alone (newSObject(null, true) sets every default and the org does not count them).
    if (verb === 'insert' ? slot.value === null || isDefault(f, slot.value) : stored && s.queried?.has(f.name.toLowerCase()) && sameValue(ctx, stored.fields.get(f.name.toLowerCase())?.value ?? null, slot.value)) continue;
    if (!access.canField(s.describe, f, 'edit')) out.push(f.name);
  }
  return out;
}

/**
 * What a user without access to a record gets when they save it (cases tests/Tst_Sharing): an update needs edit access, a delete all of it,
 * and an undelete is for the user who deleted the record or one with Modify All. A new record is never refused.
 */
function recordRefusal(ctx: NativeContext, records: RecordAccess, d: SObjectDescribe, kind: string, id: string): RowError | undefined {
  const held = id ? orgStore(ctx).records.get(id) : undefined;
  if (!held) return undefined;
  if (kind === 'update' && !records.may(d, held, 'edit')) return { code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: `insufficient access rights on cross-reference id: ${id}`, fields: [] };
  const refused = { code: 'INSUFFICIENT_ACCESS_OR_READONLY', message: 'insufficient access rights on object id', fields: [] };
  if (kind === 'delete' && !records.may(d, held, 'delete')) return refused;
  if (kind === 'undelete' && held.deleted && !records.may(d, held, 'undelete')) return refused;
  return undefined;
}

/** The records Database.delete made from an Id: a refusal of one names no Id in the DmlException (cases tests/Tst_Sharing). */
export const FROM_ID = new WeakSet<object>();

/** The refusal of a row by name: the code and the message the org gives. */
const verbName = (verb: string): string => verb.toUpperCase();

/**
 * Saves as the call asks, after the running user's permissions are checked. A user who may not read an object is refused
 * (SecurityException); one who may not do the verb gets a TypeException all or none, a row's error in a partial save; a row
 * that sets a field the user may not edit fails with CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY, the others save.
 */
export function saveChecked(ctx: NativeContext, request: SaveRequest): RowResult[] {
  const { verb, rows, allOrNone } = request;
  // One view for the checks, which all come before the save.
  const access = accessView(ctx);
  // A save that names no mode, in a class below API 67, checks no object or field permission, only the records (case tests/Tst_ApiVersionAccess).
  const restricted = !systemByVersion(ctx) && access.restricted();
  // A user who may not read the object has no record to undelete to them (case tests/Tst_MinimumAccessStandard).
  if (restricted && verb === 'undelete') {
    const unseen = rows.findIndex((row) => { const d = sobjectOf(row)?.describe; return d && !access.canObject(d, 'read'); });
    if (unseen >= 0) {
      // The statement is refused for the object; Database.undelete finds no record with that Id.
      if (request.entry === 'statement') throw new ApexException('System.SecurityException', `Access to entity '${sobjectOf(rows[unseen]!)!.describe.name}' denied`);
      const invalid = { code: 'INVALID_ID_FIELD', message: 'invalid record id', fields: [] };
      if (allOrNone) throw dmlException(ctx, verb, [{ ...invalid, index: unseen, id: null }], rows);
      const saved = save(ctx, { ...request, rows: rows.filter((_, i) => i !== unseen) });
      return rows.map((_, i) => (i === unseen ? { id: null, errors: [invalid] } : saved[i - (i > unseen ? 1 : 0)]!));
    }
  }
  const crud = restricted && (verb === 'insert' || verb === 'update' || verb === 'upsert' || verb === 'delete');
  const records = verb === 'update' || verb === 'upsert' || verb === 'delete' || verb === 'undelete' ? access.records() : null;
  if (!crud && !records) return save(ctx, request);
  const refused = new Map<number, RowError>();
  rows.forEach((row, index) => {
    const s = sobjectOf(row);
    if (!s) return;
    const d = s.describe;
    const kind = verb === 'upsert' ? (s.fields.get('id')?.value ? 'update' : 'insert') : verb;
    if (crud) {
      // An object the user may not read is refused: the exception of an all-or-none save, a row's error in a partial one (case tests/Tst_MinimumAccessDatabaseUserMode).
      if (!access.canObject(d, 'read')) {
        const message = `Access to entity '${d.name}' denied`;
        if (allOrNone) throw new ApexException('System.SecurityException', message);
        refused.set(index, { code: kind === 'delete' ? 'DELETE_FAILED' : 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message, fields: [] });
        return;
      }
      if (!access.canObject(d, OP[kind]!)) {
        const message = `DML operation ${verbName(kind)} not allowed on ${d.name}`;
        if (allOrNone) throw new ApexException('System.TypeException', message);
        refused.set(index, { code: `${verbName(kind)}_FAILED`, message, fields: [] });
        return;
      }
    }
    const hidden = records && recordRefusal(ctx, records, d, kind, String(s.fields.get('id')?.value?.v ?? ''));
    if (hidden) {
      if (allOrNone) throw dmlException(ctx, verb, [{ ...hidden, index, id: FROM_ID.has(row) ? null : String(s.fields.get('id')?.value?.v ?? '') }], rows);
      refused.set(index, hidden);
      return;
    }
    if (!crud || kind === 'delete' || kind === 'undelete') return;
    const locked = lockedFields(ctx, access, row, kind);
    if (!locked.length) return;
    const message = 'Operation failed due to fields being inaccessible on Sobject ' + d.name + ', check errors on Exception or Result! ';
    if (allOrNone) {
      const err = new ApexException('System.DmlException', message);
      const failed: DmlRow = { index, id: null, code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: `${message} fieldNames: ${locked.join(',')}`, fields: locked };
      err.data = [failed];
      throw err;
    }
    refused.set(index, { code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: `${message} fieldNames: ${locked.join(',')}`, fields: locked });
  });
  if (!refused.size) return save(ctx, request);
  const keep = rows.filter((_, i) => !refused.has(i));
  const saved = keep.length ? save(ctx, { ...request, rows: keep }) : [];
  let next = 0;
  return rows.map((_, i) => (refused.has(i) ? { id: null, errors: [refused.get(i)!] } : saved[next++]!));
}
