// UserRecordAccess: one row per record a query names, computed when the query runs (case soql/161). The running user is the admin of the cases, who may do anything with any record; every query shape not recorded is a gap.

import { NotImplementedError, boolean, conjunction, string, type NativeContext, type Query, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { orgStore, type StoredRecord } from './org-store.ts';
import { accessView, type AccessView, type RecordAccess } from './access-view.ts';
import { runningUserId } from './userinfo.ts';

export const isUserRecordAccess = (d: SObjectDescribe): boolean => d.name.toLowerCase() === 'userrecordaccess';

/**
 * The rows a query sees: one for each RecordId it asks for, whether or not the record exists (a deleted or unknown one
 * has its row too). The filter is UserId = the running user, RecordId = or IN, and Has*Access = TRUE.
 * A row of another user, or a filter by Has*Access = FALSE (which the org refuses), is a gap: no permissions of a user but the running one are known.
 */
export function accessRows(ctx: NativeContext, d: SObjectDescribe, q: Query): StoredRecord[] {
  const gap = (what: string) => new NotImplementedError(`UserRecordAccess ${what}`, ctx.loc);
  let users: Value[] = [];
  let recordIds: Value[] | undefined;
  for (const c of conjunction(q.where)) {
    if (c.kind !== 'compare' || c.path.length !== 1 || c.fn || c.toLabel) throw gap('filtered other than by UserId, RecordId and Has*Access joined by AND');
    const name = c.path[0]!.toLowerCase();
    const values = Array.isArray(c.value) ? c.value : [c.value as Value];
    if (name === 'userid' && c.op === '=') users = values;
    else if (name === 'recordid' && (c.op === '=' || c.op === 'in')) recordIds = [...(recordIds ?? []), ...values];
    else if (/^has(read|edit|delete|transfer|all)access$/.test(name) && c.op === '=' && values[0]?.t === 'Boolean' && values[0].v) continue;
    else throw gap('filtered other than by UserId =, RecordId = or IN, and Has*Access = TRUE');
  }
  if (users.length !== 1 || users[0]?.t !== 'String' || users[0].v.slice(0, 15) !== runningUserId(ctx).slice(0, 15)) throw gap('for a user other than the running one');
  if (!recordIds) throw gap('without a RecordId filter');
  const seen = new Set<string>();
  const rows: StoredRecord[] = [];
  const view = accessView(ctx);
  const sees = view.ownRecords();
  for (const id of recordIds) {
    if (id?.t !== 'String' || seen.has(id.v)) continue;
    seen.add(id.v);
    const values = sees ? restrictedAccess(ctx, view, sees, users[0], id) : administratorAccess(users[0], id);
    rows.push({ id: '', describe: d, fields: new Map(values.map(([name, value]) => [name.toLowerCase(), { name, value }])), deleted: false });
  }
  return rows;
}

/** The row of an administrator, who may do anything with any record. Nobody deletes a user or a profile, and a user is not transferred. */
function administratorAccess(user: Value, id: Value & { t: 'String' }): [string, Value][] {
  const prefix = id.v.slice(0, 3);
  return [
    ['UserId', user],
    ['RecordId', id],
    ['HasReadAccess', boolean(true)],
    ['HasEditAccess', boolean(true)],
    ['HasDeleteAccess', boolean(prefix !== '005' && prefix !== '00e')],
    ['HasTransferAccess', boolean(prefix !== '005')],
    ['HasAllAccess', boolean(true)],
    ['MaxAccessLevel', string('All')],
  ];
}

/**
 * The row of a user who is not an administrator: what the record's sharing gives, cut to the object permissions (cases tests/Tst_ShareAccess,
 * Tst_RecordAccessLevels). Full sharing access, which gives delete, gives transfer and all with the Edit permission alone. A deleted record gives
 * none. A record the run does not hold is unrecorded: a gap.
 */
function restrictedAccess(ctx: NativeContext, view: AccessView, sees: RecordAccess, user: Value, id: Value & { t: 'String' }): [string, Value][] {
  const held = orgStore(ctx).records.get(id.v);
  if (!held) throw new NotImplementedError('UserRecordAccess of a record the run does not hold, for a user who is not an administrator', ctx.loc);
  const has = (verb: 'read' | 'edit' | 'delete', permission: 'read' | 'edit' | 'delete') => !held.deleted && view.ownPermits(held.describe, permission) && sees.may(held.describe, held, verb);
  const read = has('read', 'read');
  const edit = has('edit', 'edit');
  const full = has('delete', 'edit');
  return [
    ['UserId', user],
    ['RecordId', id],
    ['HasReadAccess', boolean(read)],
    ['HasEditAccess', boolean(edit)],
    ['HasDeleteAccess', boolean(has('delete', 'delete'))],
    ['HasTransferAccess', boolean(full)],
    ['HasAllAccess', boolean(full)],
    ['MaxAccessLevel', string(full ? 'All' : edit ? 'Edit' : read ? 'Read' : 'None')],
  ];
}
