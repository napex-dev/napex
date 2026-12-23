// Test.* helpers that set up records: setCreatedDate (case tests/Tst_B3_TestData) and getStandardPricebookId (case tests/Tst_StandardPricebook).

import { ApexException, definePlugin, idSuffix, string, type NativeContext, type Value } from '@napex/plugin-api';
import { orgStore } from './org-store.ts';
import { USER_ID_RANGE } from './record-store.ts';

/** Test.setCreatedDate: rewrites CreatedDate of a record this run created; the platform rejects anything else. */
function setCreatedDate(ctx: NativeContext, [id, date]: Value[]): void {
  if (id === null || id === undefined) {
    throw new ApexException('System.InvalidParameterValueException', 'Provide the ID of a test-context sObject as the first parameter for setCreatedDate().');
  }
  const text = (id as { v: string }).v;
  const store = orgStore(ctx);
  const held = store.records.get(text);
  if (!held || held.deleted) {
    throw new ApexException(
      'System.NoDataFoundException',
      `The sObject with the ID ${text} isn’t part of this transaction. Provide the ID of an sObject that this test method created.`,
    );
  }
  if (date === null || date === undefined) {
    throw new ApexException('System.InvalidParameterValueException', 'Provide a DateTime value as the second parameter for setCreatedDate().');
  }
  store.records.update(text, (fields) => fields.set('createddate', { name: 'CreatedDate', value: date }), { asIs: true });
}

/** The Id Test.getStandardPricebookId returns: one fixed Id of the Pricebook2 prefix. The row itself is not in the store: a test's query finds no Pricebook2 (case tests/Tst_StandardPricebook). */
export const STANDARD_PRICEBOOK_ID = `01s${USER_ID_RANGE}000000001` + idSuffix(`01s${USER_ID_RANGE}000000001`);

export const testDataPlugin = definePlugin({
  name: 'stdlib/test-data',
  register(r) {
    r.defineClass('Test', {
      statics: {
        getStandardPricebookId: { params: [], returns: 'Id', impl: () => string(STANDARD_PRICEBOOK_ID) },
        setCreatedDate: { params: ['Id', 'Datetime'], returns: 'void', impl: setCreatedDate },
        // The groups here are calculated as they are saved, so there is nothing left to do (cases tests/Tst_SetupRowsGroups).
        calculatePermissionSetGroup: [
          { params: ['Id'], returns: 'void', impl: () => undefined },
          { params: ['List<Id>'], returns: 'void', impl: () => undefined },
        ],
      },
    });
  },
});
