// Flow runner: a value written to a record's field or a Date variable by an element or an assignment, which converts a Datetime for a Date to its day in GMT (cases dml/1162, 1163, 1167) and a whole Decimal for a whole number field to an Integer (case dml/1223), where Apex refuses both. An input from Apex takes the day of the running user (cases dml/1167, 1168).

import { MS_PER_DAY, NotImplementedError, dateValue, fieldValue, integer, setField, temporalOf, type FieldDescribe, type SObjectState, type Value } from '@napex/apex-model';
import { offsetAt } from '@napex/apex-values';
import { hasRecordedScale, paddedBySave } from './number-scale.ts';
import { withoutText } from './number-text.ts';

export function dayOf(v: Value, zone?: string): Value {
  const t = temporalOf(v);
  if (t?.kind !== 'Datetime') return v;
  return dateValue(Math.floor((t.key + (zone === undefined ? 0 : offsetAt(zone, t.key))) / MS_PER_DAY));
}

const LARGEST_INTEGER = 2 ** 31 - 1;

function wholeOf(f: FieldDescribe, v: Value): Value {
  if (v?.t !== 'Decimal') return v;
  const n = v.v.toNumber();
  if (!Number.isInteger(n) || Math.abs(n) > LARGEST_INTEGER) throw new NotImplementedError(`a flow that writes the number ${v.v.toString()} to the whole number field ${f.name}`);
  return integer(n);
}

export function writeSavedField(s: SObjectState, f: FieldDescribe, v: Value): void {
  writeField(s, f, paddedBySave(v, f.scale ?? 0));
}

export function writeField(s: SObjectState, f: FieldDescribe, v: Value): void {
  if (f.type !== 'int' && !hasRecordedScale(v)) throw new NotImplementedError(`the scale of the number a flow writes to the field ${f.name}`);
  setField(s, f, fieldValue(s.describe, f, f.type === 'date' ? dayOf(v) : f.type === 'int' ? wholeOf(f, v) : withoutText(v)));
}
