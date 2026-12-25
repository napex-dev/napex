// Test.setCreatedDate: only a record of the running transaction takes a new CreatedDate (case tests/Tst_B3_TestData).

import { ApexException, type Value } from '@napex/apex-model';
import type { OrgRun } from '../run/run-state.ts';

export function setStoredCreatedDate({ store }: OrgRun, id: string, date: Value): boolean {
  const held = store.records.get(id);
  if (!held || held.deleted) {
    throw new ApexException('System.NoDataFoundException', `The sObject with the ID ${id} isn’t part of this transaction. Provide the ID of an sObject that this test method created.`);
  }
  if (date === null) return false;
  store.records.update(id, (fields) => fields.set('createddate', { name: 'CreatedDate', value: date }), { asIs: true });
  return true;
}
