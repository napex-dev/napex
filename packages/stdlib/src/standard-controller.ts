// ApexPages.StandardController over a record the caller passes in (case tests/Tst_StandardController): getId, getRecord, view, edit, cancel, save, addFields.

import { ApexException, NotImplementedError, definePlugin, nullPointer, string, type NativeContext, type Value } from '@napex/plugin-api';
import { dml, recordsOf } from './database.ts';
import { idOf } from './order-of-execution/index.ts';
import { currentPageUrl, pageValue } from './visualforce.ts';

const recordOf = (self: Value): Value => (self as { v: { native: Value } }).v.native;

/** The Id of the controller's record, null while it is unsaved. */
function idText(self: Value): string | null {
  return idOf(recordsOf(recordOf(self))[0]!);
}

/** `/<id>`, the record's page; an unsaved record has none (the org throws a NullPointerException from view()). */
function recordPage(ctx: NativeContext, self: Value, redirect = false): Value {
  const id = idText(self);
  if (id === null) throw nullPointer();
  // The 15-character form; view() redirects (case sobjects/182).
  return pageValue(ctx, `/${id.slice(0, 15)}`, redirect);
}

export const standardControllerPlugin = definePlugin({
  name: 'stdlib/standard-controller',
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
        // A String of the 15-character Id, not an Id (cases tests/Tst_StandardControllerIdLength, sobjects/182).
        getId: { params: [], returns: 'String', impl: (_ctx, self) => (idText(self) === null ? null : string(idText(self)!.slice(0, 15))) },
        getRecord: { params: [], returns: 'SObject', impl: (_ctx, self) => recordOf(self) },
        view: { params: [], returns: 'PageReference', impl: (ctx, self) => recordPage(ctx, self, true) },
        cancel: { params: [], returns: 'PageReference', impl: (ctx, self) => recordPage(ctx, self) },
        // The org's retURL is the page the controller runs on, which a test has no recording of (the case does not pin it).
        edit: { params: [], returns: 'PageReference', impl: (ctx, self) => {
            const id = idText(self);
            if (id === null) throw nullPointer();
            return pageValue(ctx, `/${id}/e?retURL=${encodeURIComponent(currentPageUrl(ctx) ?? '')}`);
          } },
        save: { params: [], returns: 'PageReference', impl: (ctx, self) => {
            const results = dml(ctx, 'upsert', recordOf(self), false);
            if (results[0]!.errors.length) throw new NotImplementedError('StandardController.save() of a record the org refuses', ctx.loc);
            return recordPage(ctx, self);
          } },
        // The record came from the caller, not from the page's own query, so no field can be added to it.
        addFields: { params: ['List<String>'], returns: 'void', impl: () => {
            throw new ApexException('System.SObjectException', 'You cannot call addFields when the data is being passed into the controller by the caller.');
          } },
      },
    });
  },
});
