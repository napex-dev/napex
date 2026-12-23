// Undelete: the `undelete` statement and Database.undelete name the records to bring back from the recycle bin (case soql/129); the save is the order of execution's.
// A master record's undelete brings back the children its deletion took with it.

import { NotImplementedError, boolean, definePlugin, nullPointer, sobjectOf, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import { checkAccessLevel, withAccessLevels } from './access-level.ts';
import { orgStore } from './org-store.ts';
import { record, type RowResult } from './order-of-execution/index.ts';
import { saveChecked } from './save-access.ts';
import { errorsOf, listOf, resultValue, result, succeeded } from './database-results.ts';

/** The records an undelete is given: a record, an Id or a list of either. An Id is a record that has only its Id. */
export function undeleteRows(ctx: NativeContext, v: Value | undefined): ApexObject[] {
  if (v === null || v === undefined) throw nullPointer();
  const store = orgStore(ctx);
  const named = (id: string): ApexObject => {
    const held = store.records.get(id);
    if (!held) throw new NotImplementedError(`undelete of ${id}, which the org never had`, ctx.loc);
    return record(held.describe, new Map([['id', { name: 'Id', value: string(id) }]]));
  };
  if (v.t === 'String') return [named(v.v)];
  if (v.t !== 'Ref') throw new NotImplementedError(`undelete of a ${v.t}`, ctx.loc);
  if (sobjectOf(v.v)) return [v.v];
  const items = (v.v.native as { items?: Value[] } | undefined)?.items;
  if (!items) throw new NotImplementedError(`undelete of a ${v.v.type.name}`, ctx.loc);
  return items.map((item) => {
    const own = item?.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (item?.t === 'String') return named(item.v);
    const id = own?.fields.get('id')?.value;
    if (!own || id?.t !== 'String') throw new NotImplementedError('undelete of a record without an Id, or a null one', ctx.loc);
    return item!.v as ApexObject;
  });
}

const undelete = (ctx: NativeContext, v: Value | undefined, allOrNone = true): RowResult[] => saveChecked(ctx, { verb: 'undelete', rows: undeleteRows(ctx, v), allOrNone });

export const undeletePlugin = definePlugin({
  name: 'stdlib/undelete',
  register(r) {
    const all = (flag: Value | undefined) => (flag?.t === 'Boolean' ? flag.v : true);
    const one = (ctx: NativeContext, v: Value | undefined, flag?: Value) => resultValue(ctx, 'UndeleteResult', undelete(ctx, v, all(flag))[0]!);
    const many = (ctx: NativeContext, v: Value | undefined, flag?: Value) => listOf(ctx, 'Database.UndeleteResult', undelete(ctx, v, all(flag)).map((res) => resultValue(ctx, 'UndeleteResult', res)));
    // List<SObject> and List<Id> are one overload to the runtime (type arguments are erased): the items tell them apart.
    r.defineClass('Database', {
      statics: withAccessLevels({
        undelete: [
          { params: ['SObject'], returns: 'Database.UndeleteResult', impl: (ctx, [v]) => one(ctx, v) },
          { params: ['SObject', 'Boolean'], returns: 'Database.UndeleteResult', impl: (ctx, [v, flag]) => one(ctx, v, flag) },
          { params: ['Id'], returns: 'Database.UndeleteResult', impl: (ctx, [v]) => one(ctx, v) },
          { params: ['Id', 'Boolean'], returns: 'Database.UndeleteResult', impl: (ctx, [v, flag]) => one(ctx, v, flag) },
          { params: ['List<SObject>'], returns: 'List<Database.UndeleteResult>', impl: (ctx, [v]) => many(ctx, v) },
          { params: ['List<SObject>', 'Boolean'], returns: 'List<Database.UndeleteResult>', impl: (ctx, [v, flag]) => many(ctx, v, flag) },
          // With an AccessLevel: checked, then ignored, as the other Database methods do (case dml/262, docs/explanation/design/principles.md).
          { params: ['SObject', 'Boolean', 'System.AccessLevel'], returns: 'Database.UndeleteResult', impl: (ctx, [v, flag, level]) => { checkAccessLevel(ctx, level, 3); return one(ctx, v, flag); } },
          { params: ['Id', 'Boolean', 'System.AccessLevel'], returns: 'Database.UndeleteResult', impl: (ctx, [v, flag, level]) => { checkAccessLevel(ctx, level, 3); return one(ctx, v, flag); } },
          { params: ['List<SObject>', 'Boolean', 'System.AccessLevel'], returns: 'List<Database.UndeleteResult>', impl: (ctx, [v, flag, level]) => { checkAccessLevel(ctx, level, 3); return many(ctx, v, flag); } },
        ],
      }),
    });
    r.defineClass('UndeleteResult', {
      namespace: 'Database',
      instance: {
        getId: { params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => { const id = result(self).result.id; return id === null ? null : string(id); } },
        isSuccess: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => boolean(succeeded(result(self).result)) },
        getErrors: { params: [], returns: 'List<Database.Error>', impl: (ctx: NativeContext, self: Value) => errorsOf(ctx, result(self).result) },
      },
    });
  },
});
