// Flow runner: a value written to a record's field or a Date variable by an element or an assignment, which converts what Apex refuses: a Datetime for a Date to its day in GMT (cases dml/1162, 1163, 1167), a Date for a Datetime to its midnight in GMT, a number for a whole number field to an Integer, and any other type for a text field to its text (flow questions of #183). An input from Apex takes the day of the running user (cases dml/1167, 1168).

import { MS_PER_DAY, NotImplementedError, dateValue, datetimeValue, decimal, fieldApexType, fieldValue, integer, setField, temporalOf, type FieldDescribe, type SObjectState, type Value } from '@napex/apex-model';
import { offsetAt, setScale } from '@napex/apex-values';
import { flowGap } from '../running/gap.ts';
import { asText, notToText, type Writing } from './converted-text.ts';
import { hasRecordedScale, paddedBySave } from './number-scale.ts';
import { exactly, withoutText } from './number-text.ts';

const INTEGER_BITS = 32;

export function dayOf(v: Value, zone?: string): Value {
  const t = temporalOf(v);
  if (t?.kind !== 'Datetime') return v;
  return dateValue(Math.floor((t.key + (zone === undefined ? 0 : offsetAt(zone, t.key))) / MS_PER_DAY));
}

function midnightOf(v: Value): Value {
  const t = temporalOf(v);
  return t?.kind === 'Date' ? datetimeValue(t.key * MS_PER_DAY) : v;
}

function wholeOf(v: Value): Value {
  const number = exactly(v);
  return number ? integer(Number(BigInt.asIntN(INTEGER_BITS, setScale(number, 0, 'DOWN').unscaled))) : v;
}

export function writeSavedField(at: Writing, s: SObjectState, f: FieldDescribe, v: Value): void {
  if (f.type === 'time' && temporalOf(v)?.kind !== 'Time' && v !== null) throw flowGap(at.frame, at.element, `a save of the Time field ${f.name} given another type`);
  writeField(at, s, f, paddedBySave(v, f.scale ?? 0));
}

function atScaleOfFormula({ origin }: Writing, v: Value): Value {
  return origin?.from === 'formula' && origin.scale !== undefined && v?.t === 'Decimal' ? decimal(setScale(v.v, origin.scale, 'HALF_UP')) : v;
}

function converted(at: Writing, f: FieldDescribe, v: Value): Value {
  if (f.type === 'reference' || fieldApexType(f) === 'String') return asText(at, v);
  notToText(at, v);
  switch (f.type) {
    case 'int':
      return wholeOf(v);
    case 'date':
      return dayOf(v);
    case 'datetime':
      return midnightOf(v);
    default:
      return atScaleOfFormula(at, withoutText(v));
  }
}

function refuseUnrecordedConstant({ frame, element, origin }: Writing, f: FieldDescribe, v: Value): void {
  if (origin?.from !== 'constant' || v?.t !== 'String') return;
  if (f.type !== 'textarea' && /[\r\n]/.test(v.v)) throw flowGap(frame, element, `a constant with a line break, written to the field ${f.name}`);
  if (frame.flow.def.start.triggerType === 'RecordBeforeSave' && v.v !== v.v.trim()) throw flowGap(frame, element, `a constant with space around it, written before a save to the field ${f.name}`);
}

export function writeField(at: Writing, s: SObjectState, f: FieldDescribe, v: Value): void {
  refuseUnrecordedConstant(at, f, v);
  if (f.type === 'time' && temporalOf(v)?.kind !== 'Time') return setField(s, f, asText(at, v));
  const value = converted(at, f, v);
  if (!hasRecordedScale(value)) throw new NotImplementedError(`the scale of the number a flow writes to the field ${f.name}`);
  setField(s, f, fieldValue(s.describe, f, value));
}
