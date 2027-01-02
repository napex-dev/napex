// ?? beside a query, where no recording settles the answer: it stops with a Gap, and code of an unknown type compiles.

import { expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const room: SObjectDescribe = {
  name: 'Room__c',
  keyPrefix: 'a01',
  fields: [{ name: 'Id', type: 'id' }],
  childRelationships: [{ childSObject: 'Seat__c', field: 'Room__c', relationshipName: 'Seats__r' }],
};
const seat: SObjectDescribe = {
  name: 'Seat__c',
  keyPrefix: 'a02',
  fields: [{ name: 'Id', type: 'id' }, { name: 'Room__c', type: 'reference', referenceTo: ['Room__c'], relationshipName: 'Room__r', createable: true, nillable: true }],
};

const ran = (apex: string) => JSON.stringify(orgRuntime({ objects: [room, seat] }).runAnonymous(`insert new Room__c(); ${apex}`));

it.each([
  ['a record of another object', `Seat__c s = Database.query('SELECT Id FROM Room__c') ?? new Seat__c();`, '?? of a query that finds Room__c beside Seat__c'],
  ['a record of another object on the left', `Seat__c none; Seat__c s = none ?? Database.query('SELECT Id FROM Room__c');`, '?? of a query that finds Room__c beside Seat__c'],
  ['no child rows', `Room__c r = [SELECT Id, (SELECT Id FROM Seats__r) FROM Room__c]; List<Seat__c> seats = r.Seats__r ?? new List<Seat__c>();`, '?? on a child relationship without rows'],
])('stops at ?? with %s', (_, apex, gap) => {
  expect(ran(apex)).toContain(gap);
});

it('keeps child rows that are there', () => {
  const apex = `Room__c r = [SELECT Id FROM Room__c]; insert new Seat__c(Room__c = r.Id); r = [SELECT Id, (SELECT Id FROM Seats__r) FROM Room__c]; System.debug('seats ' + (r.Seats__r ?? new List<Seat__c>()).size());`;
  expect(ran(apex)).toContain('seats 1');
});

it('runs a long chain of queries with a fallback of an unknown type', () => {
  const chain = Array(25).fill('[SELECT Id FROM Seat__c]').join(' ?? ');
  expect(ran(`Room__c r = new Room__c(); Object o = ${chain} ?? (true ? [SELECT Id FROM Seat__c] : [SELECT Id FROM Seat__c]); System.debug('done');`)).toContain('done');
});
