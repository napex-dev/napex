// Interpreter: field errors — `record.Field.addError(msg)`, which marks the record and that field, not the field's value.

import type * as A from '@napex/parser';
import { ApexException, findField, sobjectOf, string } from '@napex/plugin-api';
import { compileExpr } from '../interpreter.ts';
import { callMethod } from './calls.ts';
import type { Build, Code } from './compiled.ts';
import { after, chainProbe } from './probes.ts';

/** A call that is a field error when its target turns out to be a record's field; `otherwise` runs when it is not, and for any other call. */
export function fieldErrorCode(b: Build, e: A.CallExpr, otherwise: Code): Code {
  const target = e.target;
  if (target?.kind !== 'Dot' || target.safe || e.name.toLowerCase() !== 'adderror') return otherwise;
  // Only a plain path is evaluated twice (here, and again by the ordinary call when this is no field error).
  if (target.target.kind !== 'Name' && target.target.kind !== 'Dot') return otherwise;
  const record = compileExpr(b, target.target);
  const message = e.args[0] && after(compileExpr(b, e.args[0]), chainProbe(b, e));
  return (rt, f) => {
    const owner = record(rt, f);
    const s = owner?.t === 'Ref' ? sobjectOf(owner.v) : undefined;
    const field = s && findField(s.describe, target.name);
    if (!s || !field) return otherwise(rt, f);
    const msg = message!(rt, f);
    rt.here = e.loc;
    if (msg === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
    const text = msg.t === 'String' ? msg.v : callMethod(rt, msg, 'getMessage', [], e.loc);
    // The native `addError(field, message)` does the rest.
    callMethod(rt, owner!, 'addError', [string(field.name), string(typeof text === 'string' ? text : text?.t === 'String' ? text.v : '')], e.loc);
    return null;
  };
}
