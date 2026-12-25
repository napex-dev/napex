// What an aggregate query does with a group's values: the aggregate function, the HAVING test, and what makes two values one group (cases soql/049-061); SUM and AVG are worked out in decimals and then held as the nearest double (case soql/342).

import { Decimal, decimal, integer, temporalOf, type AggregateFn, type QueryCondition, type Value } from '@napex/apex-model';
import { compare } from '../ordering/order.ts';
import { number } from '@napex/apex-values';

export function aggregate(all: Value[], fn: AggregateFn, keyed: (v: Value) => Value = (v) => v): Value {
  const values = all.filter((v): v is Exclude<Value, null> => v !== null);
  switch (fn) {
    case 'count':
      return integer(values.length);
    case 'count_distinct':
      return integer(new Set(values.map(keyOf)).size);
    case 'sum':
    case 'avg': {
      if (!values.length) return null;
      return decimal(Decimal.fromDouble(quotient(total(values), fn === 'sum' ? 1 : values.length)));
    }
    default: {
      if (!values.length) return null;
      return values.reduce((best, v) => {
        const c = compare(keyed(v), keyed(best))!;
        return fn === 'min' ? (c < 0 ? v : best) : c > 0 ? v : best;
      });
    }
  }
}

function total(values: Exclude<Value, null>[]): Decimal {
  return values.reduce((sum, v) => {
    const [a, b, scale] = Decimal.align(sum, v.t === 'Decimal' ? v.v : v.t === 'Double' ? Decimal.fromDouble(v.v) : Decimal.fromInt(number(v)!));
    return new Decimal(a + b, scale);
  }, Decimal.fromInt(0));
}

const PLACES = 40;

const quotient = ({ unscaled, scale }: Decimal, count: number): number => Number(`${(unscaled * 10n ** BigInt(PLACES)) / BigInt(count)}e-${scale + PLACES}`);

export function groupMatches(c: QueryCondition, holds: (c: Extract<QueryCondition, { kind: 'compare' }>) => boolean): boolean {
  if (c.kind === 'not') return !groupMatches(c.item, holds);
  if (c.kind === 'compare') return holds(c);
  return c.kind === 'and' ? c.items.every((x) => groupMatches(x, holds)) : c.items.some((x) => groupMatches(x, holds));
}

export function keyOf(v: Value): string {
  if (v === null) return 'null';
  const t = temporalOf(v);
  if (t) return `${t.kind}:${t.key}`;
  const n = number(v);
  return n !== undefined ? `n:${n}` : `${v.t}:${(v as { v: unknown }).v}`;
}

export function groupingSets(count: number, kind: 'rollup' | 'cube'): boolean[][] {
  const sets: boolean[][] = [];
  if (kind === 'rollup') for (let kept = count; kept >= 0; kept--) sets.push(Array.from({ length: count }, (_, i) => i < kept));
  else for (let mask = (1 << count) - 1; mask >= 0; mask--) sets.push(Array.from({ length: count }, (_, i) => (mask & (1 << (count - 1 - i))) !== 0));
  const none = sets.find((s) => s.every((k) => !k))!;
  return [none, ...sets.filter((s) => s !== none)];
}

export function groupRecords<R>(records: readonly R[], sets: readonly (boolean[] | undefined)[], keyFor: (r: R, kept?: boolean[]) => string, caseClash: () => Error): { rows: R[]; kept?: boolean[] }[] {
  const groups: { rows: R[]; kept?: boolean[] }[] = [];
  for (const kept of sets) {
    const byKey = new Map<string, { rows: R[]; kept?: boolean[] }>();
    const spelled = new Map<string, string>();
    for (const r of records) {
      const key = keyFor(r, kept);
      const lower = key.toLowerCase();
      if (spelled.get(lower) !== undefined && spelled.get(lower) !== key) throw caseClash();
      spelled.set(lower, key);
      let g = byKey.get(key);
      if (!g) groups.push((g = kept ? { rows: [], kept } : { rows: [] })), byKey.set(key, g);
      g.rows.push(r);
    }
  }
  return groups;
}
