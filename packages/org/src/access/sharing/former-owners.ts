// Who owned a Case before an owner change in this run: the org lets that user still delete it under Public Read/Write/Transfer (case tests/Tst_ReadWriteTransfer).

import { shortId } from '@napex/apex-model';
import type { OrgRun } from '../../records/index.ts';

const keyOf = (record: string, user: string): string => `${shortId(record)}|${shortId(user)}`;

export function noteFormerOwner(run: OrgRun, record: string, user: string): void {
  run.formerOwners.add(keyOf(record, user));
}

export const ownedBefore = (run: OrgRun, record: string, user: string): boolean => run.formerOwners.has(keyOf(record, user));
