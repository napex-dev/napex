// Emptying the recycle bin: deleted records leave it for good (cases dml/303, 263).

import { ApexException, type SourceLoc } from '@napex/apex-model';
import { countDml, type OrgRun } from '../../records/index.ts';
import type { RowResult } from '../order-of-execution/types.ts';

export function emptyRecycleBin(run: OrgRun, ids: readonly string[], isList: boolean, loc: SourceLoc): RowResult[] {
  if (!ids.length && isList) {
    const e = new ApexException('System.UnexpectedException', 'MISSING_ARGUMENT: emptyRecycleBin called with a batch of 0 ids to delete; must specify at least 1 id');
    e.uncatchable = true;
    throw e;
  }
  countDml(run, ids.length, loc);
  return ids.map((id): RowResult => {
    if (!run.store.records.empty(id).length) {
      return { id, errors: [{ code: 'INVALID_ID_FIELD', message: 'invalid record id; no recycle bin entry found', fields: [] }], errorsAbsent: false };
    }
    return { id, errors: [], errorsAbsent: true };
  });
}
