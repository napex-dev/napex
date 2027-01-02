// Flow runner: Add and Subtract on what a variable or a field of a record holds, by the type of the target (cases core/191, 223-232, tests/Tst_FlowNullDate).

import type { FlowVariable } from '@napex/schema';
import { feature, safeToShow, referenceName, Decimal, dateValue, decimal, fieldApexType, findField, sobjectOf, string, temporalOf, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import { setScale } from '@napex/apex-values';
import type { Build, Frame, Origin, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { itemsOf, kindOf } from './collections.ts';
import { asText } from './converted-text.ts';
import { doubleForm, heldForm, roundedTo, sum } from './number-scale.ts';
import { sumText } from './number-text.ts';
import { resolveReference } from './flow-reference.ts';
import { compileRead, compileWrite, objectHeld } from './references.ts';
import { slotHolding } from './resource-slot.ts';

export type Operator = 'Add' | 'Subtract';

const ADDED = { String: ['String', 'null'], Date: ['Date', 'null'], DateTime: ['Datetime', 'null'], Boolean: ['null'] } as const satisfies Record<string, readonly string[]>;
const ITEM_TYPES = { String: 'String', Date: 'Date', DateTime: 'Datetime', Boolean: 'Boolean' } as const;

type Items = keyof typeof ADDED;

const isItems = (type: string | undefined): type is Items => type !== undefined && Object.hasOwn(ADDED, type);

type Kind = { holds: 'number'; scale: number | undefined; largest?: number } | { holds: 'date' | 'text' } | { holds: 'items'; of: Items };

const ZERO = Decimal.fromInt(0);
const LARGEST_INTEGER = 2 ** 31 - 1;
const CALCULATED_FROM_NOTHING = new Set(['double', 'currency', 'int', 'date']);

function kindOfField(f: FieldDescribe | undefined): Kind | undefined {
  if (f?.type === 'double' || f?.type === 'currency') return { holds: 'number', scale: f.scale };
  if (f?.type === 'int') return { holds: 'number', scale: 0, largest: LARGEST_INTEGER };
  if (f?.type === 'date') return { holds: 'date' };
  return f && fieldApexType(f) === 'String' ? { holds: 'text' } : undefined;
}

function kindOfVariable(v: FlowVariable | undefined): Kind | undefined {
  if (!v) return undefined;
  if (v.isCollection) return isItems(v.dataType) ? { holds: 'items', of: v.dataType } : undefined;
  if (v.dataType === 'String') return { holds: 'text' };
  if (v.dataType === 'Number' || v.dataType === 'Currency') return { holds: 'number', scale: v.scale };
  return v.dataType === 'Date' ? { holds: 'date' } : undefined;
}

function decimalOf(v: Value): Decimal | undefined {
  if (v === null) return ZERO;
  const held = heldForm(v);
  return held?.t === 'Decimal' ? held.v : undefined;
}

export function compileCalculation(b: Build, element: string, target: string, operator: Operator, more: Read, origin: Origin | undefined): (fr: Frame) => void {
  const reference = resolveReference(b.def, target);
  const [field, ...deeper] = reference.path;
  const ofTriggering = reference.kind === 'global' && reference.global === '$record';
  const slot = slotHolding(b, reference);
  const object = objectHeld(reference);
  const variable = reference.kind === 'variable' ? reference.variable : undefined;
  const declared = kindOfVariable(variable);
  const isNumberVariable = !field && variable?.dataType === 'Number';
  const current = compileRead(b, element, target);
  const write = compileWrite(b, element, target, CALCULATED_FROM_NOTHING);
  const gap = (fr: Frame, detail = '') => flowGap(fr, element, `assignment operator ${operator} on ${target}${detail}`);

  const describeOf = (fr: Frame): SObjectDescribe | undefined => {
    if (ofTriggering) return fr.record && sobjectOf(fr.record)?.describe;
    const held = slot === undefined ? undefined : fr.slots[slot];
    if (held?.t === 'Ref') return sobjectOf(held.v)?.describe;
    return held === null && object ? fr.host.sobject(object) : undefined;
  };

  const targetKind = (fr: Frame): Kind | undefined => {
    if (deeper.length) return undefined;
    if (!field) return declared;
    const describe = describeOf(fr);
    const kind = describe && kindOfField(findField(describe, field));
    return ofTriggering && kind?.holds !== 'text' ? undefined : kind;
  };

  const numberFrom = (fr: Frame, kind: Extract<Kind, { holds: 'number' }>, start: Decimal, amount: Decimal, ofNothing: boolean): Value => {
    if (kind.scale === undefined) throw gap(fr, ', a number with no scale');
    const total = roundedTo(sum(start, amount, operator), kind.scale);
    if (kind.largest !== undefined && Math.abs(total.toNumber()) > kind.largest) throw gap(fr, `, a total of ${total.toString()} in a whole number field`);
    return decimal(ofNothing ? doubleForm(total) : total);
  };

  const never = deeper.length > 0 || (!field && (!declared || (operator === 'Subtract' && (declared.holds === 'items' || declared.holds === 'text'))));
  if (never) return b.gap(element, feature`assignment operator ${safeToShow(operator)} on ${referenceName(target)}`);

  return (fr) => {
    const kind = targetKind(fr);
    if (!kind) throw gap(fr);
    const [before, after] = [current(fr), more(fr)];
    const unbuilt = () => gap(fr, `, a ${kindOf(after)} on a ${kindOf(before)}`);
    switch (kind.holds) {
      case 'number': {
        const [start, amount] = [decimalOf(before), decimalOf(after)];
        if (!start || !amount) throw unbuilt();
        const total = numberFrom(fr, kind, start, amount, before === null || after === null);
        write(fr, total);
        if (isNumberVariable && operator === 'Add') fr.slots[slot!] = sumText(before, after, fr.slots[slot!]!, kind.scale);
        return;
      }
      case 'date': {
        const amount = decimalOf(after);
        const from = temporalOf(before ?? fr.host.clock().date);
        if (!amount) throw unbuilt();
        if (after === null) return;
        if (from?.kind !== 'Date') throw unbuilt();
        return write(fr, dateValue(Number(sum(Decimal.fromInt(from.key), setScale(amount, 0, 'DOWN'), operator).unscaled)));
      }
      case 'items':
        if (operator === 'Subtract') throw gap(fr);
        if (!(ADDED[kind.of] as readonly string[]).includes(kindOf(after))) throw unbuilt();
        return write(fr, fr.host.typedList(ITEM_TYPES[kind.of], [...itemsOf(before), after]));
      case 'text': {
        if (operator === 'Subtract') throw gap(fr);
        const added = field || origin?.from === 'field' ? asText({ frame: fr, element, origin }, after) : after;
        if ((added !== null && added.t !== 'String') || (before !== null && before.t !== 'String')) throw unbuilt();
        return write(fr, string((before?.v ?? '') + (added?.v ?? '')));
      }
    }
  };
}
