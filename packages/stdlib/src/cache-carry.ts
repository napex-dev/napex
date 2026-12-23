// Platform Cache from one transaction of a live org to the next (docs/explanation/design/preview.md): a value is checked when the transaction that put it ends, and rebound to the one that reads it.

import { NotImplementedError, type NativeContext, type Value } from '@napex/plugin-api';

/** The values each partition holds, by `kind|namespace.name` in lowercase. */
export type CacheStore = Map<string, Map<string, Value>>;

/** Values another transaction put. */
const carried = new WeakSet<object>();
/** The names of the types a held value holds. */
const typesOf = new WeakMap<object, ReadonlySet<string>>();
/** This transaction's rebound copies, by the value they were made from. Not carried. */
const REVIVED = { name: 'PlatformCacheRevived' };

/** The store the next transaction starts with: the same values, to be rebound when read. */
export function carriedCache(store: CacheStore): CacheStore {
  return new Map(
    [...store].map(([id, values]) => {
      for (const v of values.values()) if (v !== null) carried.add(v);
      return [id, new Map(values)];
    }),
  );
}

/** A value as this transaction holds it. One that cannot be held is dropped with a warning. */
export function revived(ctx: NativeContext, values: Map<string, Value>, key: string): Value | undefined {
  const held = values.get(key);
  if (held === undefined || held === null || !carried.has(held) || !ctx.adopt) return held;
  const made = ctx.runState(REVIVED, () => new Map<Value, Value>());
  if (!made.has(held)) {
    const own = adopted(ctx, values, key, held);
    if (own === undefined) return undefined;
    made.set(held, own);
  }
  return made.get(held)!;
}

function adopted(ctx: NativeContext, values: Map<string, Value>, key: string, v: Value, types?: Set<string>): Value | undefined {
  try {
    return ctx.adopt!(v, types);
  } catch (err) {
    if (!(err instanceof NotImplementedError)) throw err;
    values.delete(key);
    ctx.warn(`Platform Cache: the value of '${key}' cannot be held for another transaction and is left out (${err.message})`);
    return undefined;
  }
}

/**
 * At the end of a transaction that succeeded: drops, with a warning, what it put and no later one could hold.
 * Returns the names of the types the cache holds, which a transaction must load to read them.
 */
export function checkCache(ctx: NativeContext, store: CacheStore): string[] {
  const held = new Set<string>();
  for (const values of store.values()) {
    for (const [key, v] of values) {
      if (v === null) continue;
      if (!carried.has(v)) {
        const types = new Set<string>();
        if (adopted(ctx, values, key, v, types) === undefined) continue;
        typesOf.set(v, types);
      }
      for (const name of typesOf.get(v) ?? []) held.add(name);
    }
  }
  return [...held].sort();
}
