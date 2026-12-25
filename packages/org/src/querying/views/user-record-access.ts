// UserRecordAccess: one row per record a query names, computed when the query runs (case soql/161). The running user is the admin of the cases, who may do anything with any record; every query shape not recorded is a gap.

import { ApexException, NotImplementedError, boolean, conjunction, string, type Query, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import { type StoredRecord, runningUserId } from '../../records/index.ts';
import type { RecordGrants } from '../../access/index.ts';

export const isUserRecordAccess = (d: SObjectDescribe): boolean => d.name.toLowerCase() === 'userrecordaccess';

export function refuseAccessAggregate(): never {
  throw new ApexException('System.QueryException', 'Aggregate queries on UserRecordAccess are not allowed');
}

export function accessRows(at: Asking, d: SObjectDescribe, q: Query): StoredRecord[] {
  const gap = (what: string) => new NotImplementedError(`UserRecordAccess ${what}`, at.loc);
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
  if (users.length !== 1 || users[0]?.t !== 'String' || users[0].v.slice(0, 15) !== runningUserId(at.run).slice(0, 15)) throw gap('for a user other than the running one');
  if (!recordIds) throw gap('without a RecordId filter');
  const seen = new Set<string>();
  const rows: StoredRecord[] = [];
  for (const id of recordIds) {
    if (id?.t !== 'String' || seen.has(id.v)) continue;
    seen.add(id.v);
    const values = columns(users[0], id, at.access.recordAccess(id.v));
    rows.push({ id: '', describe: d, fields: new Map(values.map(([name, value]) => [name.toLowerCase(), { name, value }])), deleted: false });
  }
  return rows;
}

function columns(user: Value, id: Value, grants: RecordGrants): [string, Value][] {
  return [
    ['UserId', user],
    ['RecordId', id],
    ['HasReadAccess', boolean(grants.read)],
    ['HasEditAccess', boolean(grants.edit)],
    ['HasDeleteAccess', boolean(grants.delete)],
    ['HasTransferAccess', boolean(grants.transfer)],
    ['HasAllAccess', boolean(grants.all)],
    ['MaxAccessLevel', string(grants.all ? 'All' : grants.transfer ? 'Transfer' : grants.edit ? 'Edit' : grants.read ? 'Read' : 'None')],
  ];
}
