// Id statics (case describe/002). An Id value is a String holding the 18-character Id.

import { ApexException, definePlugin, idSuffix, string, type NativeContext, type Value } from '@napex/plugin-api';

/** The 18-character Id a text denotes: 15 characters get their suffix; anything else is no Id. */
export function toId(v: Value): Value {
  if (v === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  const s = (v as { v: string }).v;
  if (/^[0-9A-Za-z]{15}$/.test(s)) return string(s + idSuffix(s));
  if (/^[0-9A-Za-z]{18}$/.test(s)) return string(s.slice(0, 15) + idSuffix(s.slice(0, 15)));
  throw new ApexException('System.StringException', `Invalid id: ${s}`);
}

/**
 * Id.valueOf: an 18-character text keeps its own suffix. Up to API 53 any suffix passes; later the suffix must be the checksum of the
 * first 15, exactly (cases types/193, tests/Tst_NpspIdsByVersion). Where between 53 and 67 the rule changes is the reference guide's 54.
 */
function idValueOf(ctx: NativeContext, v: Value): Value {
  const made = toId(v);
  const s = (v as { v: string }).v;
  if (s.length !== 18 || (made as { v: string }).v === s) return made;
  if ((ctx.callerApiVersion() ?? Infinity) < 54) return string(s);
  throw new ApexException('System.StringException', `Invalid id: ${s}`);
}

export const idPlugin = definePlugin({
  name: 'stdlib/id',
  register(r) {
    r.defineClass('Id', {
      namespace: 'System',
      statics: {
        valueOf: { params: ['String'], returns: 'Id', impl: (ctx: NativeContext, [v]: Value[]) => idValueOf(ctx, v ?? null) },
      },
    });
  },
});
