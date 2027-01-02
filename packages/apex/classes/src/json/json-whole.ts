// JSON.deserialize into an Integer or a Long: what each can hold, alone and inside another value (cases json/157, 160, 161).

import { integer, long, wholeOfDouble, type Value } from '@napex/apex-model';
import { jsonError, type Node } from '@napex/apex-values';
import { leadPlace, placeAfter, placeBefore } from './json-places.ts';

export type Bits = 32 | 64;
type Scalar = Extract<Node, { k: 'num' | 'str' }>;

const ENDS: Record<Bits, { type: string; min: bigint; max: bigint }> = {
  32: { type: 'int', min: -(2n ** 31n), max: 2n ** 31n - 1n },
  64: { type: 'long', min: -(2n ** 63n), max: 2n ** 63n - 1n },
};

const valueOf = (whole: bigint, bits: Bits): Value => (bits === 32 ? integer(Number(whole)) : long(whole));

const isWhole = (text: string): boolean => /^[+-]?\d+$/.test(text);

export function holds(whole: bigint, bits: Bits): boolean {
  return whole >= ENDS[bits].min && whole <= ENDS[bits].max;
}

export function truncatedDouble(text: string, bits: Bits): bigint | undefined {
  const d = Number(text);
  return d < Number(ENDS[bits].min) || d > Number(ENDS[bits].max) ? undefined : wholeOfDouble(d, bits);
}

function parsed(text: string, bits: Bits): Value | undefined {
  if (!isWhole(text)) return undefined;
  const whole = BigInt(text);
  return holds(whole, bits) ? valueOf(whole, bits) : undefined;
}

export function readWholeText(text: string, bits: Bits, lead: NonNullable<Node['lead']>): Value {
  const value = parsed(text, bits);
  if (value === undefined) throw jsonError(`For input string: "${text}" at ${leadPlace(lead)}`);
  return value;
}

export function readWhole(n: Scalar, bits: Bits): Value {
  if (n.lead) return readWholeText(n.k === 'num' ? n.text : n.v, bits, n.lead);
  return n.k === 'num' ? readNumber(n, bits) : readText(n, bits);
}

function readText(n: Extract<Node, { k: 'str' }>, bits: Bits): Value {
  const text = n.v.replace(/^[\0- ]+|[\0- ]+$/g, '');
  if (text === '') return null;
  const value = parsed(text, bits);
  if (value === undefined) throw jsonError(`Value does not match expected type at ${placeBefore(n)}`);
  return value;
}

function readNumber(n: Extract<Node, { k: 'num' }>, bits: Bits): Value {
  const exact = isWhole(n.text) ? BigInt(n.text) : undefined;
  const whole = exact ?? truncatedDouble(n.text, bits);
  if (whole !== undefined && holds(whole, bits)) return valueOf(whole, bits);
  const { type, min, max } = ENDS[bits];
  const ends = exact !== undefined && holds(exact, 64) ? '' : ` (${min} - ${max})`;
  throw jsonError(`Numeric value (${n.text}) out of range of ${type}${ends} at ${placeAfter(n)}`);
}
