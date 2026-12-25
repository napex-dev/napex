// A save from Apex: the access view says which rows the running user is refused, and the rest go through the order of execution (cases tests/Tst_FieldAccess, Tst_UserModeAccess, docs/explanation/design/access.md).

import type { SaveHost } from '../save-host.ts';
import { ApexException, NotImplementedError, sobjectOf, type ApexObject, type SObjectDescribe, type SourceLoc, type Value } from '@napex/apex-model';
import type { OrgRun } from '../../records/index.ts';
import { accessView } from '../../access/index.ts';
import { traceRefused } from '../order-of-execution/trace.ts';
import { dmlException } from '../order-of-execution/exception.ts';
import { save } from '../order-of-execution/save.ts';
import { isFromId, recordFromId } from '../order-of-execution/rows.ts';
import type { DmlRow, RowError, RowResult, SaveRequest } from '../order-of-execution/types.ts';

export function saveChecked(host: SaveHost, request: SaveRequest): RowResult[] {
  const { verb, rows, allOrNone } = request;
  const access = accessView(host.run, host.caller);
  const check = verb === 'merge' ? undefined : access.saveCheck(verb);
  if (!check) return save(host, request);
  const namedByIds = verb === 'undelete' && (rows.some(isFromId) || new Set(rows.map((r) => sobjectOf(r)?.describe.name)).size > 1);
  const refused = new Map<number, RowError>();
  rows.forEach((row, index) => {
    const refusal = check(row);
    if (!refusal) return;
    const { thrown: thrownForRecords, ...error } = refusal;
    const thrown = namedByIds ? undefined : thrownForRecords;
    if (allOrNone) traceRefused(host, sobjectOf(row)!.describe.name, verb, 'access', index, [error]);
    if (allOrNone && thrown) {
      const err = new ApexException(thrown.type, thrown.message);
      if (error.fields.length) err.data = [{ ...error, index, id: null } satisfies DmlRow];
      throw err;
    }
    if (allOrNone) throw dmlException(host.loc, verb, [{ ...error, index, id: isFromId(row) && (verb !== 'undelete' || error.code === 'INVALID_ID_FIELD') ? null : String(sobjectOf(row)!.fields.get('id')?.value?.v ?? '') }], rows);
    traceRefused(host, sobjectOf(row)!.describe.name, verb, 'access', index, [error]);
    refused.set(index, error);
  });
  if (!refused.size) return save(host, request);
  const keep = rows.filter((_, i) => !refused.has(i));
  const saved = keep.length ? save(host, { ...request, rows: keep }) : [];
  let next = 0;
  return rows.map((_, i) => (refused.has(i) ? { id: null, errors: [refused.get(i)!] } : saved[next++]!));
}

export function recordNamedById(run: OrgRun, id: Extract<NonNullable<Value>, { t: 'String' }>, sobjectByKeyPrefix: (prefix: string) => SObjectDescribe | undefined, loc: SourceLoc): ApexObject {
  const describe = run.store.records.get(id.v)?.describe ?? sobjectByKeyPrefix(id.v.slice(0, 3));
  if (!describe) throw new NotImplementedError(`Database.delete of an Id whose object the schema lacks: ${id.v}`, loc, 'project-data');
  return recordFromId(describe, id);
}
