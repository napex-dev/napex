import { expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const visit: SObjectDescribe = { name: 'Visit__c', keyPrefix: 'a01', fields: [{ name: 'Id', type: 'id' }, { name: 'At__c', type: 'datetime', createable: true, nillable: true }] };

it('writes the Datetime field of a record with +0000, and a Datetime of its own with Z', () => {
  const run = orgRuntime({ objects: [visit] }).runAnonymous(`Datetime at = Datetime.newInstanceGmt(2026, 3, 10, 5, 6, 7); System.debug(JSON.serialize(new Visit__c(At__c = at)) + JSON.serialize(at));`);
  expect(JSON.stringify(run)).toMatch(/05:06:07\.000\+0000.*05:06:07\.000Z/);
});

it.each([
  ['at', '+0000'],
  ['new List<Datetime>{ at }', '+0000'],
  ["new Map<String, Object>{ 'k' => at }", '+0000'],
  ['new List<Object>{ new List<Object>{ at } }', 'Z'],
  ["new Map<String, Object>{ 'k' => new List<Object>{ at } }", 'Z'],
  ['new Holder(at)', 'Z'],
  ['new List<Object>{ new List<Object>{ new Visit__c(At__c = at) } }', '+0000'],
])('writeObject of %s ends the Datetime in %s (case json/156)', (value, zone) => {
  const run = orgRuntime({ objects: [visit] }).runAnonymous(`public class Holder { public Datetime at; public Holder(Datetime at) { this.at = at; } }
    Datetime at = Datetime.newInstanceGmt(2026, 3, 10, 5, 6, 7); JSONGenerator g = JSON.createGenerator(false); g.writeObject(${value}); System.debug(g.getAsString());`);
  expect(JSON.stringify(run)).toContain(`05:06:07.000${zone}`);
});
