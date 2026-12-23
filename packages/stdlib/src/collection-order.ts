// The order of collection keys: how Sets and Maps print them and how List.sort orders primitives (cases collections/*).

import { NotImplementedError, type Value } from '@napex/plugin-api';

/**
 * The order Sets and Maps print their keys in. Iteration follows insertion
 * order, but printing sorts (collections/011, 012, 023): null first, then
 * numbers by value, Strings by UTF-16 code unit, false before true. Objects
 * keep insertion order.
 */
export function printOrder<T>(items: T[], keyOf: (t: T) => Value): T[] {
  const tags = new Set(items.map(keyOf).filter((k) => k !== null).map((k) => k!.t));
  if (tags.size === 0 || (tags.size === 1 && tags.has('Ref'))) return items;
  if (tags.size > 1) throw new NotImplementedError(`debug format of a Set or Map whose keys mix ${[...tags].join(', ')}`);
  return [...items].sort((x, y) => compareKeys(keyOf(x), keyOf(y)));
}

export function compareKeys(a: Value, b: Value): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? -1 : 1;
  if (a.t === 'Decimal' && b.t === 'Decimal') {
    const scale = Math.max(a.v.scale, b.v.scale);
    const x = a.v.unscaled * 10n ** BigInt(scale - a.v.scale);
    const y = b.v.unscaled * 10n ** BigInt(scale - b.v.scale);
    return x < y ? -1 : x > y ? 1 : 0;
  }
  if (a.t === 'Ref' || b.t === 'Ref' || a.t === 'Decimal' || b.t === 'Decimal') return 0;
  const x = a.v as number | bigint | string | boolean;
  const y = b.v as number | bigint | string | boolean;
  return x < y ? -1 : x > y ? 1 : 0;
}
