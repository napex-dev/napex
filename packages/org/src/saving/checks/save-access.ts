// A save from Apex: the access view says which rows the running user is refused, and the rest go through the order of execution (cases tests/Tst_FieldAccess, Tst_UserModeAccess, docs/explanation/design/access.md).

import type { SaveHost } from '../save-host.ts';
import { ApexException, NotImplementedError, sobjectOf, type ApexObject, type SObjectDescribe, type SourceLoc, type Value } from '@napex/apex-model';
import type { OrgRun } from '../../records/index.ts';
import { accessView, idOf } from '../../access/index.ts';
import { traceRefused } from '../order-of-execution/trace.ts';
import { dmlException } from '../order-of-execution/exception.ts';
import { BATCH_SIZE } from '../order-of-execution/partition.ts';
import { save } from '../order-of-execution/save.ts';
import { isFromId, recordFromId } from '../order-of-execution/rows.ts';
import type { DmlRow, RowError, RowResult, SaveRequest } from '../order-of-execution/types.ts';

export function saveChecked(host: SaveHost, request: SaveRequest): RowResult[] {
  const { verb, rows, allOrNone } = request;
  const access = accessView(host.run, host.caller);
  const namedByIds = verb === 'undelete' && (request.asSObjects || rows.some(isFromId));
  const upsert = verb === 'upsert' ? request : undefined;
  const check = verb === 'merge' ? undefined : access.fileCheck(rows, verb, allOrNone, access.saveCheck({ verb, allOrNone, byId: namedByIds, upsert }));
  if (!check) return save(host, request);
  const ahead = upsert && access.fieldsAhead(upsert, allOrNone);
  if (ahead) {
    const { thrown, namesRow: _, ...error } = ahead.refusal;
    const row = rows[ahead.index]!;
    traceRefused(host, sobjectOf(row)!.describe.name, verb, 'access', ahead.index, [error]);
    throw thrownRefusal(thrown!, error, row);
  }
  const refused = new Map<number, RowError>();
  const refusedIds = new Map<number, string>();
  const unthrown: DmlRow[] = [];
  rows.forEach((row, index) => {
    const refusal = check(row);
    if (!refusal) return;
    const { thrown, namesRow, ...error } = refusal;
    if (allOrNone && !unthrown.length) traceRefused(host, sobjectOf(row)!.describe.name, verb, 'access', index, [error]);
    if (allOrNone && thrown) {
      const err = thrownRefusal(thrown, error, row);
      if (upsert?.matchOn && thrown.type === 'System.SecurityException') Object.assign(err, { uncatchable: true, bareInTestResult: true });
      throw err;
    }
    if (allOrNone) {
      unthrown.push({ ...error, index, id: isFromId(row) && (verb !== 'undelete' || error.code === 'INVALID_ID_FIELD') ? null : idOf(row) });
      if (verb === 'undelete') return;
      throw dmlException(host.loc, verb, unthrown, rows);
    }
    traceRefused(host, sobjectOf(row)!.describe.name, verb, 'access', index, [error]);
    refused.set(index, error);
    if (namesRow && idOf(row)) refusedIds.set(index, idOf(row));
  });
  if (unthrown.length) throw dmlException(host.loc, verb, unthrown, rows);
  if (!refused.size) return save(host, request);
  const keep = rows.filter((_, i) => !refused.has(i));
  if (keep.length && rows.length > BATCH_SIZE && verb !== 'undelete') throw new NotImplementedError('a partial save of more than 200 records, some of them refused for access', host.loc);
  const saved = keep.length ? save(host, { ...request, rows: keep }) : [];
  let next = 0;
  return rows.map((_, i) => (refused.has(i) ? { id: refusedIds.get(i) ?? null, errors: [refused.get(i)!] } : saved[next++]!));
}

function thrownRefusal(thrown: { type: string; message: string }, error: RowError, row: ApexObject): ApexException {
  const err = new ApexException(thrown.type, thrown.message);
  if (error.fields.length) err.data = [{ ...error, index: 0, id: idOf(row) || null } satisfies DmlRow];
  return err;
}

export function recordNamedById(run: OrgRun, id: Extract<NonNullable<Value>, { t: 'String' }>, sobjectByKeyPrefix: (prefix: string) => SObjectDescribe | undefined, loc: SourceLoc): ApexObject {
  const describe = run.store.records.get(id.v)?.describe ?? sobjectByKeyPrefix(id.v.slice(0, 3));
  if (!describe) throw new NotImplementedError(`Database.delete of an Id whose object the schema lacks: ${id.v}`, loc, 'project-data');
  return recordFromId(describe, id);
}
