// Database.upsert with an SObjectField to match on (cases dml/130-134, tests/Tst_UpsertSystemMode): the overloads only read the
// field token; matching rows to stored rows by it is the order of execution's (order-of-execution/upsert-match.ts).

import { ApexException, NotImplementedError, definePlugin, nullPointer, sobjectFieldOf, type NativeContext, type Value } from '@napex/plugin-api';
import { checkAccessLevel, withAccessLevels } from './access-level.ts';
import { recordsOf } from './database.ts';
import type { RowResult } from './order-of-execution/index.ts';
import { saveChecked } from './save-access.ts';
import { listOf, resultValue } from './database-results.ts';

const FIELD = 'Schema.SObjectField';
const AL = 'System.AccessLevel';
type Impl = (ctx: NativeContext, args: Value[]) => Value;

/** Upserts the records, matched to stored rows by the field the token names. */
function upsertMatched(ctx: NativeContext, records: Value, token: Value | undefined, all: boolean): RowResult[] {
  if (token === null || token === undefined) throw new ApexException('System.NullPointerException', 'Argument 2 cannot be null');
  const matchOn = token.t === 'Ref' ? sobjectFieldOf(token.v) : undefined;
  if (!matchOn) throw new NotImplementedError('Database.upsert with a field token that is no SObjectField', ctx.loc);
  return saveChecked(ctx, { verb: 'upsert', rows: recordsOf(records), allOrNone: all, matchOn });
}

/** The upsert overloads that take the SObjectField, with and without allOrNone and AccessLevel. */
function overloads(): { params: string[]; returns: string; impl: Impl }[] {
  const one = (ctx: NativeContext, v: Value | undefined, field: Value | undefined, all: boolean) => {
    if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Attempted to upsert a null list');
    return resultValue(ctx, 'UpsertResult', upsertMatched(ctx, v, field, all)[0]!);
  };
  const many = (ctx: NativeContext, v: Value | undefined, field: Value | undefined, all: boolean) => {
    if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Attempted to upsert a null list');
    return listOf(ctx, 'Database.UpsertResult', upsertMatched(ctx, v, field, all).map((res) => resultValue(ctx, 'UpsertResult', res)));
  };
  const flag = (v: Value | undefined) => {
    if (v === null || v === undefined) throw nullPointer();
    return v.t === 'Boolean' && v.v;
  };
  return [
    { params: ['SObject', FIELD], returns: 'Database.UpsertResult', impl: (ctx, [v, f]) => one(ctx, v, f, true) },
    { params: ['SObject', FIELD, 'Boolean'], returns: 'Database.UpsertResult', impl: (ctx, [v, f, all]) => one(ctx, v, f, flag(all)) },
    { params: ['SObject', FIELD, AL], returns: 'Database.UpsertResult', impl: (ctx, [v, f, level]) => (checkAccessLevel(ctx, level, 3), one(ctx, v, f, true)) },
    { params: ['SObject', FIELD, 'Boolean', AL], returns: 'Database.UpsertResult', impl: (ctx, [v, f, all, level]) => (checkAccessLevel(ctx, level, 4), one(ctx, v, f, flag(all))) },
    { params: ['List<SObject>', FIELD], returns: 'List<Database.UpsertResult>', impl: (ctx, [v, f]) => many(ctx, v, f, true) },
    { params: ['List<SObject>', FIELD, 'Boolean'], returns: 'List<Database.UpsertResult>', impl: (ctx, [v, f, all]) => many(ctx, v, f, flag(all)) },
    { params: ['List<SObject>', FIELD, AL], returns: 'List<Database.UpsertResult>', impl: (ctx, [v, f, level]) => (checkAccessLevel(ctx, level, 3), many(ctx, v, f, true)) },
    { params: ['List<SObject>', FIELD, 'Boolean', AL], returns: 'List<Database.UpsertResult>', impl: (ctx, [v, f, all, level]) => (checkAccessLevel(ctx, level, 4), many(ctx, v, f, flag(all))) },
  ];
}

export const databaseUpsertPlugin = definePlugin({
  name: 'stdlib/database-upsert',
  register(r) {
    r.defineClass('Database', { statics: withAccessLevels({ upsert: overloads() }) });
  },
});
