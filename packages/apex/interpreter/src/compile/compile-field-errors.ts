// Interpreter: field errors — `record.Field.addError(msg)`, which marks the record and that field, not the field's value.

import type * as A from '@napex/apex-parser';
import { ApexException, findField, sobjectOf, string } from '@napex/apex-model';
import { compileExpr } from './compile.ts';
import { callMethod } from '../calls/calls.ts';
import type { Build } from '../program/scope.ts';
import type { Code } from '../run/run.ts';
import { after, chainProbe } from '../coverage/probes.ts';

export function fieldErrorCode(b: Build, e: A.CallExpr, otherwise: Code): Code {
  const target = e.target;
  if (target?.kind !== 'Dot' || target.safe || e.name.toLowerCase() !== 'adderror') return otherwise;
  if (target.target.kind !== 'Name' && target.target.kind !== 'Dot') return otherwise;
  const record = compileExpr(b, target.target);
  const message = e.args[0] && after(compileExpr(b, e.args[0]), chainProbe(b, e));
  return (rt, f) => {
    const owner = record(rt, f);
    const s = owner?.t === 'Ref' ? sobjectOf(owner.v) : undefined;
    const field = s && findField(s.describe, target.name);
    if (!s || !field) return otherwise(rt, f);
    const msg = message!(rt, f);
    rt.at(e.loc);
    if (msg === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
    const text = msg.t === 'String' ? msg.v : callMethod(rt, msg, 'getMessage', [], e.loc);
    callMethod(rt, owner!, 'addError', [string(field.name), string(typeof text === 'string' ? text : text?.t === 'String' ? text.v : '')], e.loc);
    return null;
  };
}
