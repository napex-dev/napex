// Security.stripInaccessible and its SObjectAccessDecision (cases tests/Tst_FieldAccess, Tst_UserModeAccess; docs/explanation/design/access.md): the records without the fields the running user may not read, create or update.

import { ApexException, defineNativeClasses, string, integer, type ApexObject, type ApexType, type NativeContext, type Value } from '@napex/apex-model';
import { ACCESS_TYPES, accessView, stripInaccessible, type AccessDecision, type AccessType } from '@napex/org/access';
import { orgRun } from '../apex-host/index.ts';

const DECISION = 'SObjectAccessDecision';

const STRING = { name: 'String', args: [] };

function decide(ctx: NativeContext, type: Value, records: Value, enforceRoot: boolean): Value {
  if (type === null || records === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  const access = ctx.enumName((type as { v: ApexObject }).v)! as AccessType;
  const items = [...(ctx.items(records) ?? [])];
  const listOf = (of: ApexType, kept: Value[]) => {
    const made = ctx.construct(of, []);
    for (const record of kept) ctx.call(made, 'add', [record]);
    return made;
  };
  return ctx.newObject({ name: DECISION, args: [] }, stripInaccessible(accessView(orgRun(ctx), ctx), access, items, enforceRoot, listOf, ctx.loc));
}

const decisionOf = (self: Value): AccessDecision => (self as { v: { native: AccessDecision } }).v.native;

export const securityClasses = defineNativeClasses({
  name: 'apex-classes/security',
  register(r) {
    r.defineClass('AccessType', { namespace: 'System', enumValues: [...ACCESS_TYPES] });
    r.defineClass('Security', {
      namespace: 'System',
      statics: {
        stripInaccessible: [
          { params: ['AccessType', 'List<SObject>'], returns: DECISION, impl: (ctx, [t, rs]) => decide(ctx, t ?? null, rs ?? null, true) },
          { params: ['AccessType', 'List<SObject>', 'Boolean'], returns: DECISION, impl: (ctx, [t, rs, enforce]) => decide(ctx, t ?? null, rs ?? null, enforce?.t === 'Boolean' ? enforce.v : true) },
        ],
      },
    });
    r.defineClass(DECISION, {
      namespace: 'System',
      instance: {
        getRecords: {
          params: [],
          returns: 'List<SObject>',
          impl: (ctx, self) => {
            const names = new Set(decisionOf(self).records.map((rec) => (rec?.t === 'Ref' ? rec.v.type.name : 'SObject')));
            const list = ctx.construct({ name: 'List', args: [{ name: names.size === 1 ? [...names][0]! : 'SObject', args: [] }] }, []);
            for (const rec of decisionOf(self).records) ctx.call(list, 'add', [rec]);
            return list;
          },
        },
        getRemovedFields: {
          params: [],
          returns: 'Map<String,Set<String>>',
          impl: (ctx, self) => {
            const map = ctx.construct({ name: 'Map', args: [STRING, { name: 'Set', args: [STRING] }] }, []);
            for (const [object, fields] of decisionOf(self).removed) {
              const set = ctx.construct({ name: 'Set', args: [STRING] }, []);
              for (const f of fields) ctx.call(set, 'add', [string(f)]);
              ctx.call(map, 'put', [string(object), set]);
            }
            return map;
          },
        },
        getModifiedIndexes: {
          params: [],
          returns: 'Set<Integer>',
          impl: (ctx, self) => {
            const set = ctx.construct({ name: 'Set', args: [{ name: 'Integer', args: [] }] }, []);
            for (const i of decisionOf(self).modified) ctx.call(set, 'add', [integer(i)]);
            return set;
          },
        },
      },
    });
  },
});
