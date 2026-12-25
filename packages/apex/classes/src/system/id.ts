// Id statics (case describe/002). An Id value is a String holding the 18-character Id.

import { ApexException, defineNativeClasses, idSuffix, isIdText, string, type NativeContext, type Value } from '@napex/apex-model';

export function toId(v: Value): Value {
  if (v === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  const s = (v as { v: string }).v;
  if (isIdText(s)) return string(s.slice(0, 15) + idSuffix(s.slice(0, 15)));
  throw new ApexException('System.StringException', `Invalid id: ${s}`);
}

function idValueOf(ctx: NativeContext, v: Value): Value {
  const made = toId(v);
  const s = (v as { v: string }).v;
  if (s.length !== 18 || (made as { v: string }).v === s) return made;
  if ((ctx.callerApiVersion() ?? Infinity) < 54) return string(s);
  throw new ApexException('System.StringException', `Invalid id: ${s}`);
}

export const idClasses = defineNativeClasses({
  name: 'apex-classes/id',
  register(r) {
    r.defineClass('Id', {
      namespace: 'System',
      statics: {
        valueOf: { params: ['String'], returns: 'Id', impl: (ctx: NativeContext, [v]: Value[]) => idValueOf(ctx, v ?? null) },
      },
    });
  },
});
