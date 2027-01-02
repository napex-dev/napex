// Order of execution, the partition of a call's rows: the batches of 200 that are saved one after the next (cases dml/1233 to 1247), the kind of each row's save, and the groups of a batch (one kind) that are saved as attempts.

import { ApexException, type ApexObject } from '@napex/apex-model';
import { idOf, isFromId, sobject } from './rows.ts';
import type { Matched } from './upsert-match.ts';
import type { TriggerOp, Verb } from './types.ts';

const KINDS: TriggerOp[] = ['insert', 'update', 'delete', 'undelete'];

export function kindsOf(verb: Verb, rows: readonly ApexObject[], batch: readonly number[], match: Matched | undefined): Map<number, TriggerOp> {
  const kindOf = (i: number): TriggerOp => (verb === 'upsert' ? (match?.ids.has(i) || idOf(rows[i]!) ? 'update' : 'insert') : (verb as TriggerOp));
  return new Map(batch.filter((i) => !match?.refused.has(i)).map((i) => [i, kindOf(i)]));
}

const MAX_CHUNKS = 10;
export const BATCH_SIZE = 200;

const objectOf = (row: ApexObject): string => sobject(row).describe.name;

function runsOf(rows: readonly ApexObject[]): number[][] {
  const runs: number[][] = [];
  for (const [i, row] of rows.entries()) {
    if (i > 0 && objectOf(row) === objectOf(rows[i - 1]!)) runs[runs.length - 1]!.push(i);
    else runs.push([i]);
  }
  return runs;
}

function byObject(rows: readonly ApexObject[]): number[][] {
  const objects = new Map<string, number[]>();
  for (const [i, row] of rows.entries()) objects.set(objectOf(row), [...(objects.get(objectOf(row)) ?? []), i]);
  return [...objects.values()];
}

function cut(run: number[]): number[][] {
  const batches: number[][] = [];
  for (let start = 0; start < run.length; start += BATCH_SIZE) batches.push(run.slice(start, start + BATCH_SIZE));
  return batches;
}

export function batchesOf(verb: Verb, rows: readonly ApexObject[], asSObjects: boolean): number[][] {
  if (verb === 'undelete') return byObject(rows);
  const runs = runsOf(rows);
  if (runs.length === 1 && verb === 'delete' && (!asSObjects || isFromId(rows[0]!))) return runs;
  const batches = runs.flatMap(cut);
  if (runs.length > 1 && batches.length > MAX_CHUNKS) {
    throw new ApexException('System.TypeException', 'Cannot have more than 10 chunks in a single operation. Please rearrange the data to reduce chunking.');
  }
  return batches;
}

export function groupsOf(batch: readonly number[], kinds: ReadonlyMap<number, TriggerOp>): { kind: TriggerOp; indices: number[] }[] {
  return KINDS.map((kind) => ({ kind, indices: batch.filter((i) => kinds.get(i) === kind) })).filter(({ indices }) => indices.length);
}
