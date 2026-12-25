// Order of execution, the partition of a call's rows: the kind of each row's save, and the groups (one kind, one object) that are saved as attempts.

import type { ApexObject } from '@napex/apex-model';
import { idOf, sobject } from './rows.ts';
import type { Matched } from './upsert-match.ts';
import type { TriggerOp, Verb } from './types.ts';

const KINDS: TriggerOp[] = ['insert', 'update', 'delete', 'undelete'];

export function kindsOf(verb: Verb, rows: ApexObject[], match: Matched | undefined): (TriggerOp | null)[] {
  return rows.map((r, i) => (match?.refused.has(i) ? null : verb === 'upsert' ? (match?.ids.has(i) || idOf(r) ? 'update' : 'insert') : (verb as TriggerOp)));
}

export const MAX_CHUNKS = 10;

export function groupsOf(rows: ApexObject[], kinds: (TriggerOp | null)[]): { kind: TriggerOp; indices: number[] }[] {
  const groups: { kind: TriggerOp; indices: number[] }[] = [];
  for (const kind of KINDS) {
    let last: string | undefined;
    for (const [i, r] of rows.entries()) {
      if (kinds[i] !== kind) continue;
      const object = sobject(r).describe.name;
      if (object === last) groups[groups.length - 1]!.indices.push(i);
      else groups.push({ kind, indices: [i] });
      last = object;
    }
  }
  return groups;
}

export function chunksOf(rows: ApexObject[]): number {
  return rows.filter((r, i) => i === 0 || sobject(r).describe.name !== sobject(rows[i - 1]!).describe.name).length;
}
