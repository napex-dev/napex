// Exact decimal arithmetic for formula numbers: Salesforce computes with decimals, so 0.1 + 0.2 = 0.3.
//
// Formula numbers stay JS numbers between operations. Each operation reads its operands as the
// decimals they print as (the shortest round-trip digits), computes exactly with bigints, and
// returns the nearest JS number to the exact result.
//
// Only operands of at most 15 significant digits are read as decimals. A longer one is the
// rounded result of a division, which Salesforce carries to 34 digits: 6/11*11 is 6 there,
// and float arithmetic gets that right where reading 0.5454545454545454 as exact gives 5.99…

interface Exact {
  /** value = unscaled / 10^scale */
  unscaled: bigint;
  scale: number;
}

function exactOf(n: number): Exact {
  const m = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(n));
  if (!m) throw new Error(`no decimal for ${n}`);
  const frac = m[3] ?? '';
  const exp = Number(m[4] ?? 0);
  const unscaled = BigInt(`${m[1]}${m[2]}${frac}`);
  const scale = frac.length - exp;
  return scale >= 0 ? { unscaled, scale } : { unscaled: unscaled * 10n ** BigInt(-scale), scale: 0 };
}

function numberOf(e: Exact): number {
  return Number(`${e.unscaled}e-${e.scale}`);
}

function aligned(a: number, b: number): [bigint, bigint, number] {
  const x = exactOf(a);
  const y = exactOf(b);
  const scale = Math.max(x.scale, y.scale);
  return [x.unscaled * 10n ** BigInt(scale - x.scale), y.unscaled * 10n ** BigInt(scale - y.scale), scale];
}

const MAX_DIGITS = 15;

function significantDigits(n: number): number {
  const m = /^-?(\d+)(?:\.(\d+))?(?:e[+-]\d+)?$/.exec(String(n));
  if (!m) return Infinity;
  return `${m[1]}${m[2] ?? ''}`.replace(/^0+/, '').replace(/0+$/, '').length;
}

/** Whether both operands are finite decimals of at most 15 digits, so exact arithmetic applies. */
function exactable(a: number, b: number): boolean {
  return Number.isFinite(a) && Number.isFinite(b) && significantDigits(a) <= MAX_DIGITS && significantDigits(b) <= MAX_DIGITS;
}

export function decimalAdd(a: number, b: number): number {
  if (!exactable(a, b)) return a + b;
  const [x, y, scale] = aligned(a, b);
  return numberOf({ unscaled: x + y, scale });
}

export function decimalSubtract(a: number, b: number): number {
  if (!exactable(a, b)) return a - b;
  const [x, y, scale] = aligned(a, b);
  return numberOf({ unscaled: x - y, scale });
}

export function decimalMultiply(a: number, b: number): number {
  if (!exactable(a, b)) return a * b;
  const x = exactOf(a);
  const y = exactOf(b);
  return numberOf({ unscaled: x.unscaled * y.unscaled, scale: x.scale + y.scale });
}

/** Remainder with the sign of the dividend, as Java's BigDecimal.remainder. Divisor must not be 0. */
export function decimalRemainder(a: number, b: number): number {
  if (!exactable(a, b)) return a % b;
  const [x, y, scale] = aligned(a, b);
  return numberOf({ unscaled: x % y, scale });
}
