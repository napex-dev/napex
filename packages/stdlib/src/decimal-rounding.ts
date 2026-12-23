// Rounding a Decimal as a RoundingMode says (cases numbers/001, 004-006).

import { ApexException, Decimal } from '@napex/plugin-api';

/** num / den (den > 0) rounded to an integer as the mode says; undefined when UNNECESSARY and not exact. */
export function roundQuotient(num: bigint, den: bigint, mode: string): bigint | undefined {
  const q = num / den;
  const r = num % den;
  if (r === 0n) return q;
  const sign = num < 0n ? -1n : 1n;
  const twice = 2n * (r < 0n ? -r : r);
  let up: boolean;
  switch (mode) {
    case 'UP':
      up = true;
      break;
    case 'DOWN':
      up = false;
      break;
    case 'CEILING':
      up = sign > 0n;
      break;
    case 'FLOOR':
      up = sign < 0n;
      break;
    case 'HALF_UP':
      up = twice >= den;
      break;
    case 'HALF_DOWN':
      up = twice > den;
      break;
    case 'HALF_EVEN':
      up = twice > den || (twice === den && q % 2n !== 0n);
      break;
    default:
      return undefined;
  }
  return up ? q + sign : q;
}

/** A Decimal at a new scale, rounded as the mode says (case numbers/001). */
export function setScale(d: Decimal, scale: number, mode: string): Decimal {
  if (scale >= d.scale) return new Decimal(d.unscaled * 10n ** BigInt(scale - d.scale), scale);
  const q = roundQuotient(d.unscaled, 10n ** BigInt(d.scale - scale), mode);
  if (q === undefined) throw new ApexException('System.MathException', 'Rounding necessary');
  return new Decimal(q, scale);
}
