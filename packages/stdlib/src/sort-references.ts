// List.sort() of Ref values: SObjects in the org's field order, Comparables by compareTo, and the error for the rest (case collections/042).

import { ApexException, sobjectOf, temporalOf, type ApexObject, type NativeContext, type SObjectState, type Value } from '@napex/plugin-api';

import { selectOptionValue } from './select-option.ts';
import { compareSObjects } from './sort-sobjects.ts';

const notComparable = () => new ApexException('System.ListException', 'One or more of the items in this list is not Comparable.');

/**
 * Sorts a list holding Refs in place, nulls first, stably. Returns false when
 * the items are not all Refs (the caller handles primitives). SObjects order by
 * the org's default order (sort-sobjects). Comparable objects use their compareTo.
 * A list of two or more of anything else throws, as the org does.
 */
export function sortReferences(ctx: NativeContext, items: Value[]): boolean {
  const present = items.filter((x): x is Exclude<Value, null> => x !== null);
  if (!present.every((x) => x.t === 'Ref')) return false;
  if (present.some((x) => temporalOf(x))) return sortTemporal(items, present);
  const nullsFirst = (cmp: (a: Exclude<Value, null>, b: Exclude<Value, null>) => number) => (a: Value, b: Value): number =>
    a === null ? (b === null ? 0 : -1) : b === null ? 1 : cmp(a, b);
  let cmp: (a: Exclude<Value, null>, b: Exclude<Value, null>) => number;
  if (present.every((x) => x.t === 'Ref' && sobjectOf(x.v))) {
    cmp = (a, b) => compareSObjects(stateOf(a), stateOf(b));
  } else if (present.every((x) => selectOptionValue(x) !== undefined)) {
    // SelectOptions order by their value, whatever the labels (case types/061).
    cmp = (a, b) => (selectOptionValue(a)! < selectOptionValue(b)! ? -1 : selectOptionValue(a)! > selectOptionValue(b)! ? 1 : 0);
  } else if (present.every((x) => ctx.instanceOf(x, 'Comparable'))) {
    cmp = (a, b) => (ctx.call(a, 'compareTo', [b]) as { v: number }).v;
  } else if (present.length < 2) {
    return true;
  } else {
    throw notComparable();
  }
  items.sort(nullsFirst(cmp));
  return true;
}

/** Dates, Datetimes and Times sort by value, nulls first; a list mixing kinds, or a temporal with anything else, stays as it is (collections/102, 103, 106). */
function sortTemporal(items: Value[], present: Exclude<Value, null>[]): boolean {
  const kinds = new Set(present.map((x) => temporalOf(x)?.kind));
  if (kinds.size === 1 && !kinds.has(undefined)) {
    items.sort((a, b) => (a === null ? (b === null ? 0 : -1) : b === null ? 1 : temporalOf(a)!.key - temporalOf(b)!.key));
  }
  return true;
}

const stateOf = (x: Value): SObjectState => sobjectOf((x as { v: ApexObject }).v)!;

