// List.sort(Comparator): the order the org calls a user's compare() in, and its errors (cases stubs/013 to 017).

import { ApexException, type NativeContext, type Value } from '@napex/apex-model';

const INSERTION_BELOW = 7;

export function sortByComparator(ctx: NativeContext, items: Value[], comparator: Value): void {
  if (comparator === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null');
  const order = (a: Value, b: Value): number => {
    const r = ctx.call(comparator, 'compare', [a, b]);
    if (r === null || r === undefined || (r.t !== 'Integer' && r.t !== 'Long')) {
      throw new ApexException('System.ListException', 'One or more of the items in this list cannot be compared.');
    }
    return Number(r.v);
  };
  const sorted = [...items];
  mergeSort([...items], sorted, 0, items.length, order);
  items.splice(0, items.length, ...sorted);
}

function insertionSort(items: Value[], low: number, high: number, order: (a: Value, b: Value) => number): void {
  for (let k = low + 1; k < high; k++) {
    for (let j = k; j > low && order(items[j - 1]!, items[j]!) > 0; j--) [items[j - 1], items[j]] = [items[j]!, items[j - 1]!];
  }
}

function mergeSort(from: Value[], to: Value[], low: number, high: number, order: (a: Value, b: Value) => number): void {
  if (high - low < INSERTION_BELOW) return insertionSort(to, low, high, order);
  const mid = (low + high) >> 1;
  mergeSort(to, from, low, mid, order);
  mergeSort(to, from, mid, high, order);
  if (order(from[mid - 1]!, from[mid]!) <= 0) {
    for (let i = low; i < high; i++) to[i] = from[i]!;
    return;
  }
  for (let i = low, left = low, right = mid; i < high; i++) {
    to[i] = right >= high || (left < mid && order(from[left]!, from[right]!) <= 0) ? from[left++]! : from[right++]!;
  }
}
