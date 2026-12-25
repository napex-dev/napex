// Test.* helpers that set up records: setCreatedDate (case tests/Tst_B3_TestData) and getStandardPricebookId (case tests/Tst_StandardPricebook).

import { ApexException, defineNativeClasses, string, type NativeContext, type Value } from '@napex/apex-model';
import { setStoredCreatedDate, STANDARD_PRICEBOOK_ID } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

function setCreatedDate(ctx: NativeContext, [id, date]: Value[]): void {
  if (id === null || id === undefined) {
    throw new ApexException('System.InvalidParameterValueException', 'Provide the ID of a test-context sObject as the first parameter for setCreatedDate().');
  }
  if (!setStoredCreatedDate(orgRun(ctx), (id as { v: string }).v, date ?? null)) {
    throw new ApexException('System.InvalidParameterValueException', 'Provide a DateTime value as the second parameter for setCreatedDate().');
  }
}

export const testDataClasses = defineNativeClasses({
  name: 'apex-classes/test-data',
  register(r) {
    r.defineClass('Test', {
      statics: {
        getStandardPricebookId: { params: [], returns: 'Id', impl: () => string(STANDARD_PRICEBOOK_ID) },
        setCreatedDate: { params: ['Id', 'Datetime'], returns: 'void', impl: setCreatedDate },
        calculatePermissionSetGroup: [
          { params: ['Id'], returns: 'void', impl: () => undefined },
          { params: ['List<Id>'], returns: 'void', impl: () => undefined },
        ],
      },
    });
  },
});
