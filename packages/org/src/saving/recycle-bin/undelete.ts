// Undelete: the statement and Database.undelete bring records and their cascaded children back from the recycle bin (case soql/129).
import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, string, type ApexObject } from '@napex/apex-model';
import { recordFromId } from '../order-of-execution/rows.ts';
import type { RowResult } from '../order-of-execution/types.ts';
import { saveChecked } from '../checks/save-access.ts';

export function undeleteRows(host: SaveHost, targets: readonly (string | ApexObject)[]): ApexObject[] {
  return targets.map((target) => {
    if (typeof target !== 'string') return target;
    const held = host.run.store.records.get(target);
    if (!held) throw new NotImplementedError(`undelete of ${target}, which the org never had`, host.loc);
    return recordFromId(held.describe, string(target));
  });
}

export const undelete = (host: SaveHost, targets: readonly (string | ApexObject)[], allOrNone = true): RowResult[] => saveChecked(host, { verb: 'undelete', rows: undeleteRows(host, targets), allOrNone });
