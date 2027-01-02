// Database.emptyRecycleBin (case dml/303, 263): deleted records leave the recycle bin for good. They stay deleted rows to an ALL ROWS query; an undelete or a second emptying of them is refused.

import { resultValue } from './database-results.ts';
import { NotImplementedError, defineNativeClasses, nullPointer, sobjectOf, type NativeContext, type Value } from '@napex/apex-model';
import { orgRun } from '../apex-host/index.ts';
import { emptyRecycleBin } from '@napex/org/saving';
import { spellOutIds } from '@napex/apex-values';

function idsOf(ctx: NativeContext, v: Value | undefined): string[] {
  if (v === null || v === undefined) throw nullPointer();
  if (v.t === 'String') return [v.v];
  if (v.t !== 'Ref') throw new NotImplementedError(`Database.emptyRecycleBin of a ${v.t}`, ctx.loc);
  const own = sobjectOf(v.v);
  if (own) return [idOfRecord(ctx, own.fields.get('id')?.value)];
  spellOutIds(v);
  const items = ctx.items(v);
  if (!items) throw new NotImplementedError(`Database.emptyRecycleBin of a ${v.v.type.name}`, ctx.loc);
  return items.map((item) => {
    if (item === null) throw nullPointer();
    if (item.t === 'String') return item.v;
    const record = item.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (!record) throw new NotImplementedError('Database.emptyRecycleBin of a list with an element that is no record or Id', ctx.loc);
    return idOfRecord(ctx, record.fields.get('id')?.value);
  });
}

const idOfRecord = (ctx: NativeContext, id: Value | undefined): string => {
  if (id?.t !== 'String') throw new NotImplementedError('Database.emptyRecycleBin of a record without an Id', ctx.loc);
  return id.v;
};

export const recycleBinClasses = defineNativeClasses({
  name: 'apex-classes/recycle-bin',
  register(r) {
    const many = (ctx: NativeContext, v: Value | undefined) =>
      ctx.listOf('Database.EmptyRecycleBinResult', emptyRecycleBin(orgRun(ctx), idsOf(ctx, v), true, ctx.loc).map((res) => resultValue(ctx, 'EmptyRecycleBinResult', res)));
    r.defineClass('Database', {
      statics: {
        emptyRecycleBin: [
          { params: ['SObject'], returns: 'Database.EmptyRecycleBinResult', impl: (ctx, [v]) => resultValue(ctx, 'EmptyRecycleBinResult', emptyRecycleBin(orgRun(ctx), idsOf(ctx, v), false, ctx.loc)[0]!) },
          { params: ['List<SObject>'], returns: 'List<Database.EmptyRecycleBinResult>', impl: (ctx, [v]) => many(ctx, v) },
        ],
      },
    });
  },
});
