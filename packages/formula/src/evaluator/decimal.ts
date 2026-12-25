// Exact decimal arithmetic for formula numbers, because Salesforce computes with decimals: 0.1 + 0.2 = 0.3.

interface Exact {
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

export function significantDigits(n: number): number {
  const m = /^-?(\d+)(?:\.(\d+))?(?:e[+-]\d+)?$/.exec(String(n));
  if (!m) return Infinity;
  return `${m[1]}${m[2] ?? ''}`.replace(/^0+/, '').replace(/0+$/, '').length;
}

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

export function dividesExactly(dividend: number, divisor: number, quotient: number): boolean {
  if (![dividend, divisor, quotient].every(Number.isFinite)) return true;
  const q = exactOf(quotient);
  const d = exactOf(divisor);
  const n = exactOf(dividend);
  return q.unscaled * d.unscaled * 10n ** BigInt(n.scale) === n.unscaled * 10n ** BigInt(q.scale + d.scale);
}

export function decimalRemainder(a: number, b: number): number {
  if (!exactable(a, b)) return a % b;
  const [x, y, scale] = aligned(a, b);
  return numberOf({ unscaled: x % y, scale });
}

export function decimalRound(n: number, places: number): number {
  if (!Number.isFinite(n)) return n;
  if (places < 0 && Math.abs(n) < 10 ** -places) return 0;
  const { unscaled, scale } = exactOf(n);
  if (scale <= places) return n;
  const divisor = 10n ** BigInt(scale - places);
  const magnitude = unscaled < 0n ? -unscaled : unscaled;
  const rounded = magnitude / divisor + ((magnitude % divisor) * 2n >= divisor ? 1n : 0n);
  const signed = unscaled < 0n ? -rounded : rounded;
  return numberOf(places < 0 ? { unscaled: signed * 10n ** BigInt(-places), scale: 0 } : { unscaled: signed, scale: places });
}

export function plainDecimal(n: number): string {
  const m = /^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(String(n));
  if (!m) return String(n);
  const digits = `${m[2]}${m[3] ?? ''}`;
  const point = 1 + Number(m[4]);
  return point <= 0 ? `${m[1]}0.${'0'.repeat(-point)}${digits}` : `${m[1]}${digits.padEnd(point, '0')}`;
}

const digitsOf = (text: string): string => text.split('e')[0]!.replace(/[-.]/g, '').replace(/^0+/, '').replace(/0+$/, '');

export const heldByADouble = (literal: string): boolean => digitsOf(literal) === digitsOf(String(Number(literal)));
