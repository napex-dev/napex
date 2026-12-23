// The quotient of Decimal `/`: 33 significant digits, rounded half-even (case numbers/100).

import { ApexException, Decimal, NotImplementedError } from '@napex/plugin-api';

const PRECISION = 33;
const digitCount = (n: bigint): number => n.toString().length;

/** `a / b` as the org computes it: exact quotients keep the scale the operands imply, the rest 33 significant digits. */
export function divideDecimals(a: Decimal, b: Decimal): Decimal {
  if (b.unscaled === 0n) throw new ApexException('System.MathException', 'Divide by 0');
  const preferred = a.scale - b.scale;
  if (a.unscaled === 0n) return new Decimal(0n, preferred); // a negative scale prints as 0E+2 (case numbers/101)
  const negative = a.unscaled < 0n !== b.unscaled < 0n;
  const num = a.unscaled < 0n ? -a.unscaled : a.unscaled;
  const den = b.unscaled < 0n ? -b.unscaled : b.unscaled;

  // The quotient with `scale` decimals, half-even, and whether it is exact.
  const at = (scale: number): [bigint, boolean] => {
    const e = scale + b.scale - a.scale;
    const n = num * 10n ** BigInt(Math.max(e, 0));
    const d = den * 10n ** BigInt(Math.max(-e, 0));
    let q = n / d;
    const r2 = (n % d) * 2n;
    if (r2 > d || (r2 === d && q % 2n === 1n)) q += 1n;
    return [q, n % d === 0n];
  };

  let scale = PRECISION - (digitCount(num) - a.scale - (digitCount(den) - b.scale));
  let [q, exact] = at(scale);
  for (let i = 0; i < 3 && digitCount(q) !== PRECISION; i++) {
    scale += digitCount(q) > PRECISION ? -1 : 1;
    [q, exact] = at(scale);
  }
  if (exact) {
    while (scale > preferred && q % 10n === 0n) {
      if (scale <= 0) throw new NotImplementedError('Decimal division with an exact quotient of a negative scale');
      q /= 10n;
      scale -= 1;
    }
  }
  return new Decimal(negative ? -q : q, scale);
}
