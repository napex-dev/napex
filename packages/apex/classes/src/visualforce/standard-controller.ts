// ApexPages.StandardController over a record the caller passes in (case tests/Tst_StandardController): getId, getRecord, view, edit, cancel, save, addFields.

import { ApexException, NotImplementedError, defineNativeClasses, nullPointer, string, type NativeContext, type Value } from '@napex/apex-model';
import { dml, recordsOf } from '../database/dml-call.ts';
import { idOf } from '@napex/org/saving';
import { pageValue } from './visualforce.ts';

const TEST_REQUEST = '/services/data/v68.0/tooling/runTestsSynchronous';

const recordOf = (self: Value): Value => (self as { v: { native: Value } }).v.native;

function idText(ctx: NativeContext, self: Value): string | null {
  return idOf(recordsOf(ctx, recordOf(self))[0]!);
}

function recordPage(ctx: NativeContext, self: Value, redirect = false): Value {
  const id = idText(ctx, self);
  if (id === null) throw nullPointer();
  return pageValue(ctx, `/${id.slice(0, 15)}`, redirect);
}

export const standardControllerClasses = defineNativeClasses({
  name: 'apex-classes/standard-controller',
  register(r) {
    r.defineClass('ApexPages.StandardController', {
      namespace: 'System',
      constructors: [
        {
          params: ['SObject'],
          impl: (_ctx, self, [record]) => {
            if (record === null || record === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null');
            self.native = record;
          },
        },
      ],
      instance: {
        getId: { params: [], returns: 'String', impl: (ctx, self) => (idText(ctx, self) === null ? null : string(idText(ctx, self)!.slice(0, 15))) },
        getRecord: { params: [], returns: 'SObject', impl: (_ctx, self) => recordOf(self) },
        view: { params: [], returns: 'PageReference', impl: (ctx, self) => recordPage(ctx, self, true) },
        cancel: { params: [], returns: 'PageReference', impl: (ctx, self) => recordPage(ctx, self) },
        edit: { params: [], returns: 'PageReference', impl: (ctx, self) => {
            const id = idText(ctx, self);
            if (id === null) throw nullPointer();
            if (!ctx.runningTest()) throw new NotImplementedError('StandardController.edit() outside a test, whose retURL is the request under way', ctx.loc);
            const short = id.slice(0, 15);
            return pageValue(ctx, `/${short}/e?retURL=${encodeURIComponent(`${TEST_REQUEST}?id=${short}`)}`);
          } },
        save: { params: [], returns: 'PageReference', impl: (ctx, self) => {
            const results = dml(ctx, 'upsert', recordOf(self), false);
            if (results[0]!.errors.length) throw new NotImplementedError('StandardController.save() of a record the org refuses', ctx.loc);
            return recordPage(ctx, self);
          } },
        addFields: { params: ['List<String>'], returns: 'void', impl: () => {
            throw new ApexException('System.SObjectException', 'You cannot call addFields when the data is being passed into the controller by the caller.');
          } },
      },
    });
  },
});
