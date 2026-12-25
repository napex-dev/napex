// OrgLimits and System.OrgLimit: a scratch org's limit names, order and maxima, recorded; every limit reports 0 usage (cases limits/013, 014, 017).
import { defineNativeClasses, integer, string, type NativeContext, type Value } from '@napex/apex-model';
import { LIMITS } from '@napex/org/records';

const ORG_LIMIT = { name: 'OrgLimit', args: [] };

interface OrgLimitState {
  name: string;
  limit: number;
}

const stateOf = (self: Value): OrgLimitState => (self as { v: { native: OrgLimitState } }).v.native;

const valueOf = (_ctx: NativeContext, _s: OrgLimitState): number => 0;

const limitObjects = (ctx: NativeContext): [string, Value][] => LIMITS.map(([name, limit]) => [name, ctx.newObject(ORG_LIMIT, { name, limit } satisfies OrgLimitState)]);

export const orgLimitsClasses = defineNativeClasses({
  name: 'apex-classes/org-limits',
  register(r) {
    r.defineClass('OrgLimit', {
      namespace: 'System',
      instance: {
        getName: { params: [], returns: 'String', impl: (_ctx: NativeContext, self: Value) => string(stateOf(self).name) },
        getLimit: { params: [], returns: 'Integer', impl: (_ctx: NativeContext, self: Value) => integer(stateOf(self).limit) },
        getValue: { params: [], returns: 'Integer', impl: (ctx: NativeContext, self: Value) => integer(valueOf(ctx, stateOf(self))) },
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const s = stateOf(self);
            return string(`OrgLimit[${s.name}: consumed ${valueOf(ctx, s)} of ${s.limit}]`);
          },
        },
      },
    });
    r.defineClass('OrgLimits', {
      namespace: 'System',
      statics: {
        getAll: {
          params: [],
          returns: 'List<OrgLimit>',
          impl: (ctx: NativeContext) => {
            return ctx.listOf(ORG_LIMIT, limitObjects(ctx).map(([, l]) => l));
          },
        },
        getMap: {
          params: [],
          returns: 'Map<String,OrgLimit>',
          impl: (ctx: NativeContext) => {
            return ctx.mapOf('String', ORG_LIMIT, limitObjects(ctx).map(([name, l]) => [string(name), l]));
          },
        },
      },
    });
  },
});
