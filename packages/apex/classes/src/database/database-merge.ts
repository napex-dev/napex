// Database.merge and the `merge` statement's overloads (case dml/304): each reads its arguments, merges and shapes the Database.MergeResult.

import { saveHost } from '../apex-host/index.ts';
import { resultValue } from './database-results.ts';
import { ApexException, NotImplementedError, defineNativeClasses, nullPointer, sobjectOf, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { merge, type Merged } from '@napex/org/saving';
import { accessFlag, withAccessLevels } from './access-level.ts';
import { allOrNone } from './dml-call.ts';
import { spellOutIds } from '@napex/apex-values';

const AL = 'System.AccessLevel';

function masterOf(ctx: NativeContext, v: Value | undefined): ApexObject {
  if (v === null || v === undefined) throw nullPointer();
  if (v.t !== 'Ref' || !sobjectOf(v.v)) throw new NotImplementedError('merge into something that is no record', ctx.loc);
  return v.v;
}

function duplicateIds(ctx: NativeContext, v: Value | undefined): string[] {
  if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Duplicate records can not be null.');
  const one = (item: Value, index: number): string => {
    if (item === null) throw new ApexException('System.NullPointerException', 'Duplicate records can not be null.');
    if (item.t === 'String') return item.v;
    const record = item.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (!record) throw new NotImplementedError('merge of something that is no record or Id', ctx.loc);
    const id = record.fields.get('id')?.value;
    if (id?.t !== 'String') throw new ApexException('System.StringException', `Invalid id at index ${index}: null`);
    return id.v;
  };
  if (v.t === 'String') return [v.v];
  if (v.t !== 'Ref') throw new NotImplementedError(`merge of a ${v.t}`, ctx.loc);
  if (sobjectOf(v.v)) return [one(v, 0)];
  spellOutIds(v);
  const items = ctx.items(v);
  if (!items) throw new NotImplementedError(`merge of a ${v.v.type.name}`, ctx.loc);
  return items.map(one);
}

export const mergeClasses = defineNativeClasses({
  name: 'apex-classes/merge',
  register(r) {
    const resultOf = (ctx: NativeContext, done: Merged): Value =>
      resultValue(ctx, 'MergeResult', { id: done.id, errors: done.errors, errorsAbsent: !done.errors.length }, { lists: { mergedrecordids: done.merged, updatedrelatedids: done.related } });
    const one = (ctx: NativeContext, master: Value | undefined, others: Value | undefined, all: boolean) => resultOf(ctx, merge(saveHost(ctx), masterOf(ctx, master), () => duplicateIds(ctx, others), all));
    const many = (ctx: NativeContext, master: Value | undefined, others: Value | undefined, all: boolean) => ctx.listOf('Database.MergeResult', [one(ctx, master, others, all)]);
    const overloads = (second: string, list: boolean) => {
      const make = list ? many : one;
      const returns = list ? 'List<Database.MergeResult>' : 'Database.MergeResult';
      return [
        { params: ['SObject', second], returns, impl: (ctx: NativeContext, [m, o]: Value[]) => make(ctx, m, o, true) },
        { params: ['SObject', second, 'Boolean'], returns, impl: (ctx: NativeContext, [m, o, all]: Value[]) => make(ctx, m, o, allOrNone(all, 'merge')) },
        { params: ['SObject', second, 'Boolean', AL], returns, impl: (ctx: NativeContext, [m, o, all, level]: Value[]) => { return make(ctx, m, o, accessFlag(ctx, all, 'merge', level, 4)); } },
      ];
    };
    r.defineClass('Database', {
      statics: withAccessLevels({
        merge: [...overloads('SObject', false), ...overloads('Id', false), ...overloads('List<SObject>', true)],
      }),
    });
  },
});
