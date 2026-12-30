// Flow runner: Add and Subtract on a number or a date that a variable or a field of a record variable holds (cases core/223, tests/Tst_FlowNullDate).

import { Decimal, dateValue, decimal, findField, integer, newSObject, sobjectOf, temporalOf, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import { setScale } from '@napex/apex-values';
import type { Build, Frame, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { compileRead, compileWrite } from './references.ts';

export type Operator = 'Add' | 'Subtract';

type Kind = { holds: 'number'; scale: number | undefined; whole?: true } | { holds: 'date' };

const LARGEST_INTEGER = 2 ** 31 - 1;
const ZERO = Decimal.fromInt(0);

function kindOfField(f: FieldDescribe | undefined): Kind | undefined {
  if (f?.type === 'double' || f?.type === 'currency') return { holds: 'number', scale: f.scale };
  if (f?.type === 'int') return { holds: 'number', scale: 0, whole: true };
  return f?.type === 'date' ? { holds: 'date' } : undefined;
}

function decimalOf(v: Value): Decimal | undefined {
  if (v === null) return ZERO;
  if (v.t === 'Decimal') return v.v;
  if (v.t === 'Double') return Decimal.fromDouble(v.v);
  return v.t === 'Integer' || v.t === 'Long' ? Decimal.fromInt(v.v) : undefined;
}

function sum(before: Decimal, more: Decimal, operator: Operator): Decimal {
  const [a, b, scale] = Decimal.align(before, more);
  return new Decimal(operator === 'Add' ? a + b : a - b, scale);
}

function sameNumber(x: Decimal, y: Decimal): boolean {
  const [a, b] = Decimal.align(x, y);
  return a === b;
}

export function compileCalculation(b: Build, element: string, target: string, operator: Operator, more: Read): (fr: Frame) => boolean {
  const [head = '', field, ...deeper] = target.split('.');
  const slot = b.slotNamed(head.toLowerCase());
  if (slot === undefined || deeper.length) return () => false;
  const variable = [...b.def.variables.values()].find((v) => v.name.toLowerCase() === head.toLowerCase());
  const current = compileRead(b, element, target);
  const write = compileWrite(b, element, target);

  const missingRecord = (fr: Frame): SObjectDescribe | undefined =>
    fr.slots[slot] === null && variable?.objectType && !variable.isCollection ? fr.host.sobject(variable.objectType) : undefined;

  const kindOf = (fr: Frame): Kind | undefined => {
    if (field) {
      const held = fr.slots[slot]!;
      const describe = held?.t === 'Ref' ? sobjectOf(held.v)?.describe : missingRecord(fr);
      return describe && kindOfField(findField(describe, field));
    }
    if (!variable || variable.isCollection) return undefined;
    if (variable.dataType === 'Number' || variable.dataType === 'Currency') return { holds: 'number', scale: variable.scale };
    return variable.dataType === 'Date' ? { holds: 'date' } : undefined;
  };

  const calculate = (fr: Frame, kind: Kind): Value => {
    const [before, after] = [current(fr), more(fr)];
    const unbuilt = () => flowGap(fr, element, `assignment operator ${operator} with a ${after?.t ?? 'null'} on a ${before?.t ?? 'null'}`);
    const amount = decimalOf(after);
    if (!amount) throw unbuilt();
    if (kind.holds === 'date') {
      if (after === null) return before;
      const from = temporalOf(before ?? fr.host.clock().date);
      if (from?.kind !== 'Date') throw unbuilt();
      return dateValue(Number(sum(Decimal.fromInt(from.key), setScale(amount, 0, 'DOWN'), operator).unscaled));
    }
    const start = decimalOf(before);
    if (!start) throw unbuilt();
    if (kind.scale === undefined) throw flowGap(fr, element, `assignment operator ${operator} on ${target}, a number with no scale`);
    const exact = setScale(sum(start, amount, operator), kind.scale, 'HALF_UP');
    const rounded = Decimal.fromDouble(exact.toNumber());
    if (!sameNumber(exact, rounded)) throw flowGap(fr, element, `assignment operator ${operator} with a result of more digits than a Double holds`);
    if (!kind.whole) return decimal(rounded);
    const whole = exact.toNumber();
    if (Math.abs(whole) > LARGEST_INTEGER) throw flowGap(fr, element, `assignment operator ${operator} with a result past the whole numbers of ${target}`);
    return integer(whole);
  };

  return (fr) => {
    const kind = kindOf(fr);
    if (!kind) return false;
    const value = calculate(fr, kind);
    const describe = field ? missingRecord(fr) : undefined;
    if (describe) {
      if (value === null) throw flowGap(fr, element, `assignment operator ${operator} of nothing to ${target}, a record variable with no value`);
      fr.slots[slot] = { t: 'Ref', v: newSObject(describe) };
    }
    write(fr, value);
    return true;
  };
}
