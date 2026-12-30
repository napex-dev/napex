import { expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const visit: SObjectDescribe = { name: 'Visit__c', keyPrefix: 'a01', fields: [{ name: 'Id', type: 'id' }, { name: 'At__c', type: 'datetime', createable: true, nillable: true }] };

it('writes the Datetime field of a record with +0000, and a Datetime of its own with Z', () => {
  const run = orgRuntime({ objects: [visit] }).runAnonymous(`Datetime at = Datetime.newInstanceGmt(2026, 3, 10, 5, 6, 7); System.debug(JSON.serialize(new Visit__c(At__c = at)) + JSON.serialize(at));`);
  expect(JSON.stringify(run)).toMatch(/05:06:07\.000\+0000.*05:06:07\.000Z/);
});
