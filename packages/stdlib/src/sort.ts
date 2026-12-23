// List.sort(Comparator): the order the org calls a user's compare() in, and its errors (cases stubs/013 to 017).

import { ApexException, type NativeContext, type Value } from '@napex/plugin-api';

/** Lists up to this long are insertion sorted, the one order of compare() calls the org's recordings pin (stubs/013). */
const INSERTION_MAX = 32;

/**
 * Sorts `items` in place by a user's `Comparator`, stably. A short list is
 * insertion sorted from the right: each element moves left while
 * `compare(earlier, element) > 0`, the earlier one as first argument. A longer
 * list is merge sorted (the org's call order there is not pinned). A compare()
 * that returns null fails the sort; one that throws fails it with its error.
 */
export function sortByComparator(ctx: NativeContext, items: Value[], comparator: Value): void {
  if (comparator === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null');
  const order = (a: Value, b: Value): number => {
    const r = ctx.call(comparator, 'compare', [a, b]);
    if (r === null || r === undefined || (r.t !== 'Integer' && r.t !== 'Long')) {
      throw new ApexException('System.ListException', 'One or more of the items in this list cannot be compared.');
    }
    return Number(r.v);
  };
  const sorted = items.length <= INSERTION_MAX ? insertionSort(items, order) : mergeSort(items, order);
  items.splice(0, items.length, ...sorted);
}

function insertionSort(items: Value[], order: (a: Value, b: Value) => number): Value[] {
  const out = [...items];
  for (let k = 1; k < out.length; k++) {
    const x = out[k]!;
    let j = k - 1;
    while (j >= 0 && order(out[j]!, x) > 0) {
      out[j + 1] = out[j]!;
      j--;
    }
    out[j + 1] = x;
  }
  return out;
}

function mergeSort(items: Value[], order: (a: Value, b: Value) => number): Value[] {
  if (items.length <= INSERTION_MAX) return insertionSort(items, order);
  const mid = items.length >> 1;
  const left = mergeSort(items.slice(0, mid), order);
  const right = mergeSort(items.slice(mid), order);
  const out: Value[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) out.push(order(left[i]!, right[j]!) > 0 ? right[j++]! : left[i++]!);
  while (i < left.length) out.push(left[i++]!);
  while (j < right.length) out.push(right[j++]!);
  return out;
}
