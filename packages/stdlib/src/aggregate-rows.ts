// The query rows an aggregate query counts toward Limits.getQueryRows (case soql/195): the source rows of each group it returns, except that a query of only COUNT counts one row a group.

import type { NativeContext, Value } from '@napex/plugin-api';

const COUNTED = new WeakMap<object, number>();

/** What a group of `sourceRows` counts, given the aggregate functions of the SELECT: a function that reads field values (SUM, MIN, MAX, AVG, COUNT_DISTINCT), or none, counts every source row; COUNT alone counts one. */
export function groupRows(functions: readonly string[], sourceRows: number): number {
  return functions.length && functions.every((fn) => fn === 'count') ? 1 : sourceRows;
}

/** Notes how many query rows the AggregateResult list `list` counts. */
export function noteAggregateRows(list: Value, rows: number): void {
  if (list?.t === 'Ref') COUNTED.set(list.v, rows);
}

/** The rows noted for an aggregate query's list, if it is one. */
export function aggregateRowsOf(_ctx: NativeContext, list: Value): number | undefined {
  return list?.t === 'Ref' ? COUNTED.get(list.v) : undefined;
}
