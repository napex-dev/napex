// What an aggregate query does with a group's values: the aggregate function, the HAVING test, and what makes two values one group (cases soql/049-061).

import { Decimal, decimal, integer, temporalOf, type AggregateFn, type NativeContext, type QueryCondition, type Value } from '@napex/plugin-api';
import { compare, number, test } from './soql-values.ts';

/** The aggregate of a field's values over a group's records: nulls are skipped, and a group with no values has null (cases soql/049, 053). */
export function aggregate(all: Value[], fn: AggregateFn): Value {
  const values = all.filter((v): v is Exclude<Value, null> => v !== null);
  switch (fn) {
    case 'count':
      return integer(values.length);
    case 'count_distinct':
      return integer(new Set(values.map(keyOf)).size);
    case 'sum':
    case 'avg': {
      if (!values.length) return null;
      // The org adds as Doubles: the sum of Integers is 70.0, of 10.50 and 20.25 is 30.75 (cases soql/049, 050).
      const sum = values.reduce((t, v) => t + number(v)!, 0);
      return decimal(Decimal.fromDouble(fn === 'sum' ? sum : sum / values.length));
    }
    default: {
      if (!values.length) return null;
      return values.reduce((best, v) => {
        const c = compare(v, best)!;
        return fn === 'min' ? (c < 0 ? v : best) : c > 0 ? v : best;
      });
    }
  }
}

/** Evaluates a HAVING condition: `valueOf` gives a comparison's aggregate or grouped value for the group. */
export function groupMatches(ctx: NativeContext, c: QueryCondition, valueOf: (c: Extract<QueryCondition, { kind: 'compare' }>) => Value): boolean {
  if (c.kind === 'not') return !groupMatches(ctx, c.item, valueOf);
  if (c.kind === 'compare') return test(ctx, c, valueOf(c));
  return c.kind === 'and' ? c.items.every((x) => groupMatches(ctx, x, valueOf)) : c.items.some((x) => groupMatches(ctx, x, valueOf));
}

/** What makes two values the same group or the same distinct value. */
export function keyOf(v: Value): string {
  if (v === null) return 'null';
  const t = temporalOf(v);
  if (t) return `${t.kind}:${t.key}`;
  const n = number(v);
  return n !== undefined ? `n:${n}` : `${v.t}:${(v as { v: unknown }).v}`;
}
