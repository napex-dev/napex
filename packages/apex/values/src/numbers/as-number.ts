// The number an Integer, Long, Double or Decimal value holds.

import type { Value } from '@napex/apex-model';

export function number(v: Exclude<Value, null>): number | undefined {
  if (v.t === 'Integer' || v.t === 'Double') return v.v;
  if (v.t === 'Long') return Number(v.v);
  if (v.t === 'Decimal') return v.v.toNumber();
  return undefined;
}
