// Order of execution, the partition of a call's rows: the kind of each row's save, and the groups (one kind, one object) that are saved as attempts.

import type { ApexObject } from '@napex/plugin-api';
import { idOf, sobject } from './rows.ts';
import type { Matched } from './upsert-match.ts';
import type { RowKind, Verb } from './types.ts';

/** The order the kinds are saved in. */
const KINDS: RowKind[] = ['insert', 'update', 'delete', 'undelete'];

/**
 * The kind of each row's save: the verb's, except an upsert row is an update when it has an Id or the match field found one,
 * and an insert otherwise. A row the match field refused has no kind: it saves nothing.
 */
export function kindsOf(verb: Verb, rows: ApexObject[], match: Matched | undefined): (RowKind | null)[] {
  return rows.map((r, i) => (match?.refused.has(i) ? null : verb === 'upsert' ? (match?.ids.has(i) || idOf(r) ? 'update' : 'insert') : (verb as RowKind)));
}

/** The most runs of one object a list may hold (case dml/334). */
export const MAX_CHUNKS = 10;

/**
 * The groups of row indices that are saved together, in save order: every kind in turn, and within it every run of rows of one object, in list order
 * (a list of several objects is saved a run at a time, each run with its own triggers: cases dml/334, triggers/057).
 */
export function groupsOf(rows: ApexObject[], kinds: (RowKind | null)[]): { kind: RowKind; indices: number[] }[] {
  const groups: { kind: RowKind; indices: number[] }[] = [];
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

/** How many runs of one object a list holds. */
export function chunksOf(rows: ApexObject[]): number {
  return rows.filter((r, i) => i === 0 || sobject(r).describe.name !== sobject(rows[i - 1]!).describe.name).length;
}
