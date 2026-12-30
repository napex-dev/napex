// Flow runner: the scale of a number: the form a flow holds it in, the Double form Apex reads back, and the rounding to the scale of what holds it (cases core/214, 223-227, 229-232). A number whose scale no recording tells keeps its value, and stops only where the scale would be seen.

import { Decimal, decimal, type Value } from '@napex/apex-model';
import { setScale } from '@napex/apex-values';

class UnrecordedScale extends Decimal {}

const FIRST_UNRECORDED_DEFAULT = 10;

function identical(a: Decimal, b: Decimal): boolean {
  return a.scale === b.scale && a.unscaled === b.unscaled;
}

function unlessDoubleDiffers(d: Decimal): Decimal {
  return identical(d, doubleForm(d)) ? d : new UnrecordedScale(d.unscaled, d.scale);
}

function withoutZeros(d: Decimal): Decimal {
  let { unscaled, scale } = d;
  while (scale > 0 && unscaled % 10n === 0n) [unscaled, scale] = [unscaled / 10n, scale - 1];
  return new Decimal(unscaled, scale);
}

export function doubleForm(d: Decimal): Decimal {
  return Decimal.fromDouble(d.toNumber());
}

export function heldForm(v: Value): Value {
  if (v?.t === 'Integer') return decimal(Decimal.fromInt(v.v));
  if (v?.t === 'Long') return decimal(unlessDoubleDiffers(Decimal.fromInt(v.v)));
  return v?.t === 'Double' ? decimal(Decimal.fromDouble(v.v)) : v;
}

export function defaultForm(written: Decimal): Decimal {
  const held = withoutZeros(written);
  return held.scale === 0 && Math.abs(held.toNumber()) < FIRST_UNRECORDED_DEFAULT ? held : unlessDoubleDiffers(held);
}

export function linkedForm(d: Decimal, scale: number | undefined): Decimal {
  return unlessDoubleDiffers(scale !== undefined && d.scale > scale ? setScale(d, scale, 'HALF_UP') : d);
}

export function roundedTo(d: Decimal, scale: number): Decimal {
  const rounded = setScale(d, scale, 'HALF_UP');
  const [before, after] = Decimal.align(d, rounded);
  return before === after ? d : doubleForm(rounded);
}

export function sum(before: Decimal, more: Decimal, operator: 'Add' | 'Subtract'): Decimal {
  const plain = (x: Decimal, y: Decimal) => {
    const [a, b, scale] = Decimal.align(x, y);
    return new Decimal(operator === 'Add' ? a + b : a - b, scale);
  };
  const total = plain(before, more);
  const other = plain(...([before, more].map((d) => (d instanceof UnrecordedScale ? doubleForm(d) : d)) as [Decimal, Decimal]));
  return identical(total, other) ? total : new UnrecordedScale(total.unscaled, total.scale);
}

export function paddedBySave(v: Value, places: number): Value {
  if (v?.t !== 'Decimal' || hasRecordedScale(v) || Math.max(v.v.scale, doubleForm(v.v).scale) > places) return v;
  return decimal(new Decimal(v.v.unscaled, v.v.scale));
}

export function hasRecordedScale(v: Value): boolean {
  return v?.t !== 'Decimal' || !(v.v instanceof UnrecordedScale);
}
