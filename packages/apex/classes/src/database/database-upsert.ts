// Database.upsert matching on an SObjectField: the overloads; row matching is in order-of-execution/upsert-match.ts (cases dml/130-134).
import { saveHost } from '../apex-host/index.ts';
import { resultValue } from './database-results.ts';
import { ApexException, NotImplementedError, defineNativeClasses, sobjectFieldOf, type NativeContext, type Value } from '@napex/apex-model';
import { accessFlag, checkAccessLevel, withAccessLevels } from './access-level.ts';
import { allOrNone, argumentForm, recordsOf } from './dml-call.ts';
import { type RowResult, saveChecked } from '@napex/org/saving';

const FIELD = 'Schema.SObjectField';
const AL = 'System.AccessLevel';
type Impl = (ctx: NativeContext, args: Value[]) => Value;

function upsertMatched(ctx: NativeContext, records: Value, token: Value | undefined, all: boolean): RowResult[] {
  if (token === null || token === undefined) throw new ApexException('System.NullPointerException', 'Argument 2 cannot be null');
  const matchOn = token.t === 'Ref' ? sobjectFieldOf(token.v) : undefined;
  if (!matchOn) throw new NotImplementedError('Database.upsert with a field token that is no SObjectField', ctx.loc);
  return saveChecked(saveHost(ctx), { verb: 'upsert', rows: recordsOf(ctx, records), allOrNone: all, matchOn, ...argumentForm(records) });
}

function overloads(): { params: string[]; returns: string; impl: Impl }[] {
  const one = (ctx: NativeContext, v: Value | undefined, field: Value | undefined, all: boolean) => {
    if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Attempted to upsert a null list');
    return resultValue(ctx, 'UpsertResult', upsertMatched(ctx, v, field, all)[0]!);
  };
  const many = (ctx: NativeContext, v: Value | undefined, field: Value | undefined, all: boolean) => {
    if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Attempted to upsert a null list');
    return ctx.listOf('Database.UpsertResult', upsertMatched(ctx, v, field, all).map((res) => resultValue(ctx, 'UpsertResult', res)));
  };
  return [
    { params: ['SObject', FIELD], returns: 'Database.UpsertResult', impl: (ctx, [v, f]) => one(ctx, v, f, true) },
    { params: ['SObject', FIELD, 'Boolean'], returns: 'Database.UpsertResult', impl: (ctx, [v, f, all]) => one(ctx, v, f, allOrNone(all, 'upsert')) },
    { params: ['SObject', FIELD, AL], returns: 'Database.UpsertResult', impl: (ctx, [v, f, level]) => (checkAccessLevel(ctx, level, 3), one(ctx, v, f, true)) },
    { params: ['SObject', FIELD, 'Boolean', AL], returns: 'Database.UpsertResult', impl: (ctx, [v, f, all, level]) => { return one(ctx, v, f, accessFlag(ctx, all, 'upsert', level, 4)); } },
    { params: ['List<SObject>', FIELD], returns: 'List<Database.UpsertResult>', impl: (ctx, [v, f]) => many(ctx, v, f, true) },
    { params: ['List<SObject>', FIELD, 'Boolean'], returns: 'List<Database.UpsertResult>', impl: (ctx, [v, f, all]) => many(ctx, v, f, allOrNone(all, 'upsert')) },
    { params: ['List<SObject>', FIELD, AL], returns: 'List<Database.UpsertResult>', impl: (ctx, [v, f, level]) => (checkAccessLevel(ctx, level, 3), many(ctx, v, f, true)) },
    { params: ['List<SObject>', FIELD, 'Boolean', AL], returns: 'List<Database.UpsertResult>', impl: (ctx, [v, f, all, level]) => { return many(ctx, v, f, accessFlag(ctx, all, 'upsert', level, 4)); } },
  ];
}

export const databaseUpsertClasses = defineNativeClasses({
  name: 'apex-classes/database-upsert',
  register(r) {
    r.defineClass('Database', { statics: withAccessLevels({ upsert: overloads() }) });
  },
});
