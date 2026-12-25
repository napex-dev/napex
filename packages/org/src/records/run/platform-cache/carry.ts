// Platform Cache from one transaction of a live org to the next (docs/explanation/design/preview.md): a value is checked when the transaction that put it ends, and rebound to the one that reads it.

import { NotImplementedError, type CachePartition, type SourceLoc, type Value } from '@napex/apex-model';
import type { OrgRun } from '../run-state.ts';
import { wasCarried } from '../carried-values.ts';
import { gapOfHeld, unrecorded } from '../../store/unheld.ts';

const typesOf = new WeakMap<object, ReadonlySet<string>>();

export interface CacheHost {
  readonly run: OrgRun;
  readonly loc: SourceLoc;
  partitions(): readonly CachePartition[];
  adopt?(value: Value, types?: Set<string>): Value;
}

export function revived(host: CacheHost, values: Map<string, Value>, key: string): Value | undefined {
  const held = values.get(key);
  if (held === undefined || held === null) return held;
  refuseUnheld(host, held);
  if (!wasCarried(held) || !host.adopt) return held;
  const made = host.run.cache.revived;
  if (!made.has(held)) {
    const own = adopted(host, values, key, held);
    if (own === undefined) refuseUnheld(host, values.get(key)!);
    made.set(held, own!);
  }
  return made.get(held)!;
}

function refuseUnheld(host: CacheHost, held: NonNullable<Value>): void {
  const why = gapOfHeld('', '', held);
  if (why !== undefined) throw new NotImplementedError(why, host.loc);
}

function adopted(host: CacheHost, values: Map<string, Value>, key: string, v: Value, types?: Set<string>): Value | undefined {
  try {
    return host.adopt!(v, types);
  } catch (err) {
    if (!(err instanceof NotImplementedError)) throw err;
    values.set(key, unrecorded(`the Platform Cache value of '${key}', which cannot be held for another transaction (${err.feature})`));
    return undefined;
  }
}

export function settleValues(host: CacheHost): string[] {
  const held = new Set<string>();
  for (const values of host.run.cache.values.values()) {
    for (const [key, v] of values) {
      if (v === null || gapOfHeld('', '', v) !== undefined) continue;
      if (!wasCarried(v)) {
        const types = new Set<string>();
        if (adopted(host, values, key, v, types) === undefined) continue;
        typesOf.set(v, types);
      }
      for (const name of typesOf.get(v) ?? []) held.add(name);
    }
  }
  return [...held].sort();
}
