// Database.undelete and Database.UndeleteResult (case soql/129).

import { saveHost } from '../apex-host/index.ts';
import { RESULT_MEMBERS, resultJson, resultValue } from './database-results.ts';
import { NotImplementedError, defineNativeClasses, nullPointer, sobjectOf, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { undelete } from '@napex/org/saving';
import { accessFlag, withAccessLevels } from './access-level.ts';
import { allOrNone } from './dml-call.ts';

export function undeleteTargets(ctx: NativeContext, v: Value | undefined): (string | ApexObject)[] {
  if (v === null || v === undefined) throw nullPointer();
  if (v.t === 'String') return [v.v];
  if (v.t !== 'Ref') throw new NotImplementedError(`undelete of a ${v.t}`, ctx.loc);
  if (sobjectOf(v.v)) return [v.v];
  const items = ctx.items(v);
  if (!items) throw new NotImplementedError(`undelete of a ${v.v.type.name}`, ctx.loc);
  return items.map((item) => {
    if (item?.t === 'String') return item.v;
    const own = item?.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (own?.fields.get('id')?.value?.t !== 'String') throw new NotImplementedError('undelete of a record without an Id, or a null one', ctx.loc);
    return item!.v as ApexObject;
  });
}

export const undeleteClasses = defineNativeClasses({
  name: 'apex-classes/undelete',
  register(r) {
    const one = (ctx: NativeContext, v: Value | undefined, all = true) => resultValue(ctx, 'UndeleteResult', undelete(saveHost(ctx), undeleteTargets(ctx, v), all)[0]!);
    const many = (ctx: NativeContext, v: Value | undefined, all = true) => ctx.listOf('Database.UndeleteResult', undelete(saveHost(ctx), undeleteTargets(ctx, v), all).map((res) => resultValue(ctx, 'UndeleteResult', res)));
    r.defineClass('Database', {
      statics: withAccessLevels({
        undelete: [
          { params: ['SObject'], returns: 'Database.UndeleteResult', impl: (ctx, [v]) => one(ctx, v) },
          { params: ['SObject', 'Boolean'], returns: 'Database.UndeleteResult', impl: (ctx, [v, flag]) => one(ctx, v, allOrNone(flag, 'undelete')) },
          { params: ['Id'], returns: 'Database.UndeleteResult', impl: (ctx, [v]) => one(ctx, v) },
          { params: ['Id', 'Boolean'], returns: 'Database.UndeleteResult', impl: (ctx, [v, flag]) => one(ctx, v, allOrNone(flag, 'undelete')) },
          { params: ['List<SObject>'], returns: 'List<Database.UndeleteResult>', impl: (ctx, [v]) => many(ctx, v) },
          { params: ['List<SObject>', 'Boolean'], returns: 'List<Database.UndeleteResult>', impl: (ctx, [v, flag]) => many(ctx, v, allOrNone(flag, 'undelete')) },
          { params: ['SObject', 'Boolean', 'System.AccessLevel'], returns: 'Database.UndeleteResult', impl: (ctx, [v, flag, level]) => { return one(ctx, v, accessFlag(ctx, flag, 'undelete', level, 3)); } },
          { params: ['Id', 'Boolean', 'System.AccessLevel'], returns: 'Database.UndeleteResult', impl: (ctx, [v, flag, level]) => { return one(ctx, v, accessFlag(ctx, flag, 'undelete', level, 3)); } },
          { params: ['List<SObject>', 'Boolean', 'System.AccessLevel'], returns: 'List<Database.UndeleteResult>', impl: (ctx, [v, flag, level]) => { return many(ctx, v, accessFlag(ctx, flag, 'undelete', level, 3)); } },
        ],
      }),
    });
    r.defineClass('UndeleteResult', { namespace: 'Database', json: resultJson, instance: RESULT_MEMBERS });
  },
});
