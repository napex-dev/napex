// Datacloud.FindDuplicates and FindDuplicatesByIds: what each record's duplicate rules find, a result per input record (case soql/247).

import { saveHost } from '../apex-host/index.ts';
import { boolean, defineNativeClasses, sobjectOf, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { spelledItemsOf } from '@napex/apex-values';
import { findDuplicates, givenToCheck, storedToCheck, type Checked, type DuplicateFound } from '@napex/org/saving';


function resultsOf(ctx: NativeContext, records: Checked[]): Value {
  const results = findDuplicates(saveHost(ctx), records).map((findings) => ctx.newObject({ name: 'Datacloud.FindDuplicatesResult', args: [] }, findings));
  return ctx.listOf('Datacloud.FindDuplicatesResult', results);
}

const given = (ctx: NativeContext, list: Value | undefined) => givenToCheck(saveHost(ctx), (ctx.items(list ?? null) ?? []).map((item) => (item?.t === 'Ref' ? sobjectOf(item.v) : undefined)));

const stored = (ctx: NativeContext, list: Value | undefined) => storedToCheck(saveHost(ctx), spelledItemsOf(list ?? null) ?? [], (prefix) => ctx.sobjectByKeyPrefix(prefix));

const findingsOf = (self: Value) => (self as { v: ApexObject }).v.native as DuplicateFound[];

export const findDuplicatesClasses = defineNativeClasses({
  name: 'apex-classes/find-duplicates',
  register(r) {
    r.defineClass('FindDuplicates', {
      namespace: 'Datacloud',
      statics: {
        findDuplicates: { params: ['List<SObject>'], returns: 'List<Datacloud.FindDuplicatesResult>', impl: (ctx: NativeContext, [list]: Value[]) => resultsOf(ctx, given(ctx, list)) },
      },
    });
    r.defineClass('FindDuplicatesByIds', {
      namespace: 'Datacloud',
      statics: {
        findDuplicatesByIds: { params: ['List<Id>'], returns: 'List<Datacloud.FindDuplicatesResult>', impl: (ctx: NativeContext, [list]: Value[]) => resultsOf(ctx, stored(ctx, list)) },
      },
    });
    r.defineClass('FindDuplicatesResult', {
      namespace: 'Datacloud',
      instance: {
        isSuccess: { params: [], returns: 'Boolean', impl: () => boolean(true) },
        getErrors: { params: [], returns: 'List<Database.Error>', impl: (ctx: NativeContext) => ctx.listOf('Database.Error', []) },
        getDuplicateResults: {
          params: [],
          returns: 'List<Datacloud.DuplicateResult>',
          impl: (ctx: NativeContext, self: Value) => ctx.listOf('Datacloud.DuplicateResult', findingsOf(self).map((f) => ctx.newObject({ name: 'Datacloud.DuplicateResult', args: [] }, f))),
        },
      },
    });
  },
});
