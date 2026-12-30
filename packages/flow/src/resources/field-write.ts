// Flow runner: a value written to a record's field or a Date variable by an element or an assignment, which converts a Datetime for a Date to its day in GMT, where Apex refuses it (cases dml/1162, 1163, 1167). An input from Apex takes the day of the running user (cases dml/1167, 1168).

import { MS_PER_DAY, dateValue, fieldValue, setField, temporalOf, type FieldDescribe, type SObjectState, type Value } from '@napex/apex-model';
import { offsetAt } from '@napex/apex-values';
import { withoutText } from './number-text.ts';

export function dayOf(v: Value, zone?: string): Value {
  const t = temporalOf(v);
  if (t?.kind !== 'Datetime') return v;
  return dateValue(Math.floor((t.key + (zone === undefined ? 0 : offsetAt(zone, t.key))) / MS_PER_DAY));
}

export function writeField(s: SObjectState, f: FieldDescribe, v: Value): void {
  setField(s, f, fieldValue(s.describe, f, f.type === 'date' ? dayOf(v) : withoutText(v)));
}
