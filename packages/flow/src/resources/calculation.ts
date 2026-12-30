// Flow runner: Add and Subtract on what a variable or a field of a record holds, by the type of the target (cases core/191, 223-227, tests/Tst_FlowNullDate).

import type { FlowVariable } from '@napex/schema';
import { Decimal, dateValue, decimal, fieldApexType, findField, sobjectOf, string, temporalOf, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import { setScale } from '@napex/apex-values';
import type { Build, Frame, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { itemsOf } from './collections.ts';
import { isSettled, sameNumber, shortest } from './number-scale.ts';
import { compileRead, compileWrite, recordVariable } from './references.ts';

export type Operator = 'Add' | 'Subtract';

type Kind = { holds: 'number'; scale: number | undefined } | { holds: 'date' | 'text' | 'texts' };

const ZERO = Decimal.parse('0.0');
const CALCULATED_FROM_NOTHING = new Set(['double', 'currency', 'int', 'date']);

function kindOfField(f: FieldDescribe | undefined): Kind | undefined {
  if (f?.type === 'double' || f?.type === 'currency') return { holds: 'number', scale: f.scale };
  if (f?.type === 'int') return { holds: 'number', scale: 0 };
  if (f?.type === 'date') return { holds: 'date' };
  return f && fieldApexType(f) === 'String' ? { holds: 'text' } : undefined;
}

function kindOfVariable(v: FlowVariable | undefined): Kind | undefined {
  if (v?.dataType === 'String') return { holds: v.isCollection ? 'texts' : 'text' };
  if (!v || v.isCollection) return undefined;
  if (v.dataType === 'Number' || v.dataType === 'Currency') return { holds: 'number', scale: v.scale };
  return v.dataType === 'Date' ? { holds: 'date' } : undefined;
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

export function compileCalculation(b: Build, element: string, target: string, operator: Operator, more: Read): (fr: Frame) => void {
  const [head = '', field, ...deeper] = target.split('.');
  const lower = head.toLowerCase();
  const slot = b.slotNamed(lower);
  const object = recordVariable(b, head);
  const declared = kindOfVariable([...b.def.variables.values()].find((v) => v.name.toLowerCase() === lower));
  const current = compileRead(b, element, target);
  const write = compileWrite(b, element, target, CALCULATED_FROM_NOTHING);
  const gap = (fr: Frame, detail = '') => flowGap(fr, element, `assignment operator ${operator} on ${target}${detail}`);

  const describeOf = (fr: Frame): SObjectDescribe | undefined => {
    if (lower === '$record') return fr.record && sobjectOf(fr.record)?.describe;
    const held = slot === undefined ? undefined : fr.slots[slot];
    if (held?.t === 'Ref') return sobjectOf(held.v)?.describe;
    return held === null && object ? fr.host.sobject(object) : undefined;
  };

  const kindOf = (fr: Frame): Kind | undefined => {
    if (deeper.length) return undefined;
    if (!field) return declared;
    const describe = describeOf(fr);
    const kind = describe && kindOfField(findField(describe, field));
    return lower === '$record' && kind?.holds !== 'text' ? undefined : kind;
  };

  const numberFrom = (fr: Frame, kind: Extract<Kind, { holds: 'number' }>, start: Decimal, amount: Decimal, ofNothing: boolean): Value => {
    if (kind.scale === undefined) throw gap(fr, ', a number with no scale');
    const total = sum(start, amount, operator);
    const exact = setScale(total, kind.scale, 'HALF_UP');
    if (!sameNumber(exact, Decimal.fromDouble(exact.toNumber()))) throw gap(fr, ', with a result of more digits than a Double holds');
    if (!ofNothing && sameNumber(total, exact)) return decimal(total);
    if (field && !isSettled(exact)) throw gap(fr, `, with the result ${exact.toString()}`);
    return decimal(shortest(exact));
  };

  return (fr) => {
    const kind = kindOf(fr);
    if (!kind) throw gap(fr);
    const [before, after] = [current(fr), more(fr)];
    const unbuilt = () => gap(fr, `, a ${after?.t ?? 'null'} on a ${before?.t ?? 'null'}`);
    switch (kind.holds) {
      case 'number': {
        const [start, amount] = [decimalOf(before), decimalOf(after)];
        if (!start || !amount) throw unbuilt();
        return write(fr, numberFrom(fr, kind, start, amount, before === null || after === null));
      }
      case 'date': {
        const amount = decimalOf(after);
        const from = temporalOf(before ?? fr.host.clock().date);
        if (!amount) throw unbuilt();
        if (after === null) return;
        if (from?.kind !== 'Date') throw unbuilt();
        return write(fr, dateValue(Number(sum(Decimal.fromInt(from.key), setScale(amount, 0, 'DOWN'), operator).unscaled)));
      }
      case 'texts':
        if (operator === 'Subtract') throw gap(fr);
        if (after !== null && after.t !== 'String') throw unbuilt();
        return write(fr, fr.host.textList([...itemsOf(before), after]));
      case 'text':
        if (operator === 'Subtract') throw gap(fr);
        if ((after === null && field) || (after !== null && after.t !== 'String') || (before !== null && before.t !== 'String')) throw unbuilt();
        return write(fr, string((before?.v ?? '') + (after?.v ?? '')));
    }
  };
}
