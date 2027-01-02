import { expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const room: SObjectDescribe = {
  name: 'Room__c',
  keyPrefix: 'a01',
  fields: [{ name: 'Id', type: 'id' }, { name: 'Size__c', type: 'double', createable: true, updateable: true, nillable: true }],
  childRelationships: [{ childSObject: 'Seat__c', field: 'Room__c', relationshipName: 'Seats__r' }],
};
const seat: SObjectDescribe = {
  name: 'Seat__c',
  keyPrefix: 'a02',
  fields: [{ name: 'Id', type: 'id' }, { name: 'Room__c', type: 'reference', referenceTo: ['Room__c'], relationshipName: 'Room__r', createable: true, nillable: true }],
};

const ran = (apex: string) => JSON.stringify(orgRuntime({ objects: [room, seat] }).runAnonymous(apex));

const roomOf = (seats: number) => `Room__c r = new Room__c(); insert r; List<Seat__c> seats = new List<Seat__c>(); for (Integer i = 0; i < ${seats}; i++) seats.add(new Seat__c(Room__c = r.Id)); insert seats;`;

it.each([['JSON.serialize(r2)'], ['Security.stripInaccessible(AccessType.READABLE, new List<Room__c>{ r2 })']])('%s stops where the child rows are not all at hand', (read) => {
  const loop = `for (List<Room__c> page : [SELECT Id, (SELECT Id FROM Seats__r) FROM Room__c]) { Room__c r2 = page[0]; Object o = ${read}; System.debug('read'); }`;
  expect(ran(roomOf(199) + loop)).toContain('read');
  expect(ran(roomOf(200) + loop)).toContain('of a record whose child rows a for loop over a query holds in part');
});

it('reads a query in the loop batch by batch, and a list made before the loop not again', () => {
  const rooms = `List<Room__c> made = new List<Room__c>(); for (Integer i = 0; i < 201; i++) made.add(new Room__c(Size__c = 1)); insert made; Decimal sum = 0; Boolean first = true;`;
  const body = `{ if (first) { for (Room__c m : made) m.Size__c = 5; update made; first = false; } sum += r.Size__c; } System.debug('sum ' + sum);`;
  expect(ran(`${rooms} for (Room__c r : [SELECT Size__c FROM Room__c]) ${body}`)).toContain('sum 205');
  expect(ran(`${rooms} List<Room__c> held = [SELECT Size__c FROM Room__c]; for (Room__c r : held) ${body}`)).toContain('sum 201');
});
