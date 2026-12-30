// Flow runner: how a flow writes a number as text. The number carries its text from where it came: given by Apex, held by the flow itself, or read at a declared scale. One that came any other way carries none, and so stops a condition that needs it (cases dml/1215, 1218-1220, triggers/072). A sum and a large default are recorded as text only: any other read of them is a Gap.

import { Decimal, decimal, type Value } from '@napex/apex-model';
import { setScale } from '@napex/apex-values';

interface Written {
  text: string;
  scale: number;
  savedField?: true;
  textOnly?: true;
}

const EXPONENT = /e/i;
const SMALLEST_HELD = 0.001;

const written = (v: Value): Written | undefined => (v as { written?: Written } | null)?.written;

export const numberText = (v: Value): string | undefined => written(v)?.text;

export const isTextOnly = (v: Value): boolean => written(v)?.textOnly === true;

function writtenAs(v: Value, as: Written | undefined): Value {
  if (v === null || (!as && !written(v))) return v;
  const { written: _, ...plain } = v as NonNullable<Value> & { written?: Written };
  return (as ? { ...plain, written: as } : plain) as Value;
}

export const withoutText = (v: Value): Value => writtenAs(v, undefined);

export function textOnly(v: Value): Value {
  const as = written(v);
  return writtenAs(v, as && { ...as, textOnly: true });
}

const decimalsOf = (text: string): number => text.split('.')[1]?.length ?? 0;

function exactly(v: Value): Decimal | undefined {
  if (v?.t === 'Decimal') return v.v;
  if (v?.t === 'Integer' || v?.t === 'Long') return Decimal.fromInt(v.v);
  return v?.t === 'Double' && Number.isFinite(v.v) ? Decimal.fromDouble(v.v) : undefined;
}

const sameNumber = (a: Decimal, b: Decimal): boolean => {
  const [x, y] = Decimal.align(a, b);
  return x === y;
};

export function givenByApex(v: Value): Value {
  const text = v?.t === 'Integer' || v?.t === 'Long' || v?.t === 'Decimal' ? String(v.v) : undefined;
  return writtenAs(v, text === undefined || EXPONENT.test(text) ? undefined : { text, scale: decimalsOf(text) });
}

export function heldByFlow(v: Value, literal: string): Value {
  const n = Number(literal);
  if (n !== 0 && Math.abs(n) < SMALLEST_HELD) return withoutText(v);
  const text = Decimal.fromDouble(n).toString().replace(/\.0$/, '');
  return writtenAs(v, { text, scale: EXPONENT.test(text) ? 0 : decimalsOf(text) });
}

export function atDeclaredScale(v: Value, scale: number | undefined): Value {
  const exact = exactly(v);
  if (!exact || scale === undefined) return withoutText(v);
  const scaled = setScale(exact, scale, 'HALF_UP');
  return writtenAs(v, sameNumber(exact, scaled) ? { text: scaled.toString(), scale } : undefined);
}

export function savedField(v: Value, scale: number | undefined): Value {
  const read = atDeclaredScale(v, scale);
  const as = written(read);
  return writtenAs(read, as && { ...as, savedField: true });
}

export function sameText(from: Value, to: Value, scale: number | undefined): Value {
  if (!written(from)) return withoutText(to);
  const { savedField: _, ...as } = written(from)!;
  return writtenAs(to, scale === undefined || as.scale <= scale ? as : undefined);
}

export function sum(before: Value, after: Value, scale: number | undefined): Value | undefined {
  if (before?.t !== 'Decimal' || after?.t !== 'Decimal' || !written(before) || !written(after)?.savedField) return undefined;
  const [a, b, most] = Decimal.align(before.v, after.v);
  const total = atDeclaredScale(decimal(new Decimal(a + b, most)), scale);
  return written(after)!.scale === scale && written(total) ? textOnly(total) : undefined;
}
