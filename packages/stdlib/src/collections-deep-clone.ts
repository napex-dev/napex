// deepClone of a List's items and of a Map's values: each SObject cloned deep (cases sobjects/052, collections/117, 118).

import { NotImplementedError, boolean, type NativeContext, type Value } from '@napex/plugin-api';
import { HashStore } from './collections-store.ts';

/** List.deepClone: the given flags (preserveId, timestamps, autonumber) reach clone(). */
export function deepCloneItems(ctx: NativeContext, items: Value[], flags: Value[]): Value[] {
  const [preserveId, timestamps, autonumber] = [0, 1, 2].map((i) => flags[i] ?? boolean(false));
  return items.map((x) => {
    if (x === null) return null;
    if (!ctx.instanceOf(x, 'SObject')) throw new NotImplementedError('List.deepClone on a List of something other than SObjects', ctx.loc);
    return ctx.call(x, 'clone', [preserveId!, boolean(true), timestamps!, autonumber!]);
  });
}

/** Map.deepClone: keys kept, each value a deep copy that keeps its Id; the org's overload takes no flags. */
export function deepCloneValues(ctx: NativeContext, source: HashStore): HashStore {
  const store = new HashStore();
  for (const e of source.entries()) {
    const v = e.value;
    if (v !== null && !ctx.instanceOf(v, 'SObject')) throw new NotImplementedError('Map.deepClone on a Map of something other than SObjects', ctx.loc);
    store.put(ctx, e.key, v === null ? null : ctx.call(v, 'clone', [boolean(true), boolean(true), boolean(false), boolean(false)]));
  }
  return store;
}
