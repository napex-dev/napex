// The query engine: ORDER BY a picklist field sorts by the picklist's own order, then the values it does not list alphabetically (cases soql/130, 214).

import { string, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { ownField } from './soql-label.ts';

/**
 * The sort key of a value under ORDER BY: for a picklist field its place in the picklist, then, after every listed value, the values it does not list
 * in code point order (a stage written 'Won' or 'Lost' that the picklist lacks); the value itself for any other field. Null stays null.
 */
export function orderKeyOf(d: SObjectDescribe, path: readonly string[], v: Value): Value {
  const f = ownField(d, path);
  const picklist = f?.type === 'picklist' ? f.picklist : undefined;
  if (!picklist || v?.t !== 'String') return v;
  const values = picklist.map((p) => p.value);
  // The RowCause of a share table sorts Manual before Owner, though the describe of a standard share table lists Owner first (cases tests/Tst_StdShareRows, dml/146).
  if (f?.name === 'RowCause' && /Share$/.test(d.name) && values.indexOf('Owner') >= 0 && values.indexOf('Manual') > values.indexOf('Owner')) values.splice(values.indexOf('Owner'), 0, ...values.splice(values.indexOf('Manual'), 1));
  const at = values.indexOf(v.v);
  // Query strings compare without regard to case; the code points in hex give the order the org uses here ('Zed' before 'beta').
  const unlisted = [...v.v].map((c) => c.codePointAt(0)!.toString(16).padStart(6, '0')).join('');
  return string(at < 0 ? `1${unlisted}` : `0${String(at).padStart(8, '0')}`);
}
