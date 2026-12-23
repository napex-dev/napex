// List: the items of `new List<T>(n)`, which holds n nulls, not an empty list with room for n (case collections/120).

import { ApexException, nullPointer, type Value } from '@napex/plugin-api';

export function nullsOf(n: Value | undefined): Value[] {
  if (n === null || n === undefined) throw nullPointer();
  const size = (n as { v: number }).v;
  if (size < 0) throw new ApexException('System.ListException', `Invalid initial list size: ${size}`);
  return new Array<Value>(size).fill(null);
}
