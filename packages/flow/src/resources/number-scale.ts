// Flow runner: the scale of a number: the one a flow stores for a value it is given, a literal or a result, and the one a number variable is read back with (cases core/214, 223-227).

import { Decimal, decimal, type Value } from '@napex/apex-model';

export function sameNumber(x: Decimal, y: Decimal): boolean {
  const [a, b] = Decimal.align(x, y);
  return a === b;
}

export function shortest(d: Decimal): Decimal {
  let { unscaled, scale } = d;
  while (scale > 1 && unscaled % 10n === 0n) [unscaled, scale] = [unscaled / 10n, scale - 1];
  return scale < 1 ? new Decimal(unscaled * 10n ** BigInt(1 - scale), 1) : new Decimal(unscaled, scale);
}

export function isSettled(d: Decimal): boolean {
  const asDouble = Decimal.fromDouble(d.toNumber());
  return !sameNumber(asDouble, d) || asDouble.scale === shortest(d).scale;
}

export function storedNumber(v: Value): Value {
  if (v?.t === 'Integer' || v?.t === 'Long') return decimal(Decimal.fromInt(v.v));
  return v?.t === 'Double' ? decimal(shortest(Decimal.fromDouble(v.v))) : v;
}

export function readBack(d: Decimal): Decimal {
  const asDouble = Decimal.fromDouble(d.toNumber());
  return sameNumber(asDouble, d) ? asDouble : shortest(d);
}
