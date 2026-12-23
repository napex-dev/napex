// Database.emptyRecycleBin (case dml/303, 263): deleted records leave the recycle bin for good. They stay deleted rows to an ALL ROWS query; an undelete or a second emptying of them is refused.

import { ApexException, NotImplementedError, definePlugin, nullPointer, sobjectOf, type NativeContext, type Value } from '@napex/plugin-api';
import { countDml } from './limits.ts';
import { orgStore } from './org-store.ts';
import { listOf, resultValue } from './database-results.ts';
import type { RowResult } from './order-of-execution/index.ts';

/** The Ids named by a record, an Id, or a list of either. A list of Ids and a list of records are one overload to the runtime (type arguments are erased). */
function idsOf(ctx: NativeContext, v: Value | undefined): string[] {
  if (v === null || v === undefined) throw nullPointer();
  if (v.t === 'String') return [v.v];
  if (v.t !== 'Ref') throw new NotImplementedError(`Database.emptyRecycleBin of a ${v.t}`, ctx.loc);
  const own = sobjectOf(v.v);
  if (own) return [idOfRecord(ctx, own.fields.get('id')?.value)];
  const items = (v.v.native as { items?: Value[] } | undefined)?.items;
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

/** Empties each Id from the bin, as one DML statement of that many rows; an Id that is not in the bin is that row's error. */
function emptyBin(ctx: NativeContext, ids: string[], isList: boolean): RowResult[] {
  // The org refuses an empty list with an exception no catch block takes (case dml/263).
  if (!ids.length && isList) {
    const e = new ApexException('System.UnexpectedException', 'MISSING_ARGUMENT: emptyRecycleBin called with a batch of 0 ids to delete; must specify at least 1 id');
    e.uncatchable = true;
    throw e;
  }
  const store = orgStore(ctx);
  countDml(ctx, ids.length);
  return ids.map((id): RowResult => {
    if (!store.records.empty(id).length) {
      return { id, errors: [{ code: 'INVALID_ID_FIELD', message: 'invalid record id; no recycle bin entry found', fields: [] }], errorsAbsent: false };
    }
    // A success has no errors list at all: getErrors() is null (case dml/303).
    return { id, errors: [], errorsAbsent: true };
  });
}

export const recycleBinPlugin = definePlugin({
  name: 'stdlib/recycle-bin',
  register(r) {
    const many = (ctx: NativeContext, v: Value | undefined) =>
      listOf(ctx, 'Database.EmptyRecycleBinResult', emptyBin(ctx, idsOf(ctx, v), true).map((res) => resultValue(ctx, 'EmptyRecycleBinResult', res)));
    r.defineClass('Database', {
      statics: {
        emptyRecycleBin: [
          { params: ['SObject'], returns: 'Database.EmptyRecycleBinResult', impl: (ctx, [v]) => resultValue(ctx, 'EmptyRecycleBinResult', emptyBin(ctx, idsOf(ctx, v), false)[0]!) },
          { params: ['List<SObject>'], returns: 'List<Database.EmptyRecycleBinResult>', impl: (ctx, [v]) => many(ctx, v) },
        ],
      },
    });
  },
});
