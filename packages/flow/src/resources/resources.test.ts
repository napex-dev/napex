import { describe, expect, it } from 'vitest';
import { string } from '@napex/apex-model';
import { assign, fakeFlows, flow, reference, sobjectNamed, startAt, to, variable } from '../running/fake-flow-host.ts';

const owned = sobjectNamed('Owned__c', [], { fields: [{ name: 'Id', type: 'id' }, { name: 'OwnerId', type: 'reference', referenceTo: ['Group', 'User'], relationshipName: 'Owner' }] });
const user = sobjectNamed('User');

const got = `<recordLookups><name>Get_Row</name><getFirstRecordOnly>true</getFirstRecordOnly><object>Owned__c</object><storeOutputAutomatically>true</storeOutputAutomatically>${to('Read')}</recordLookups>`;
const read = (path: string) => fakeFlows([flow('Reads', startAt('Get_Row') + got + assign('Read', 'vOut', reference(path)) + variable('vOut', 'String', 'output'))], {}, [owned, user]).invoke();

describe('a path off a record that a Get Records did not find', () => {
  it('is checked first, so that one no recording covers stops with its Gap', () => {
    expect(() => read('Get_Row.Owner:User.Name')).toThrow('a polymorphic lookup of Get_Row');
    expect(() => read('Get_Row.Nope__r.Name')).toThrow('a relationship of Get_Row');
    expect(() => read('Get_Row.Owner:User.Nope__c')).toThrow('a relationship of Get_Row');
  });
});

describe('$User', () => {
  const reads = (path: string) => fakeFlows([flow('Reads', startAt('Read') + assign('Read', 'vOut', reference(path)) + variable('vOut', 'String', 'output'))], { userId: () => string('005000000000001') }).invoke();

  it('gives its Id as the host holds it, and stops at any other field', () => {
    expect(reads('$User.Id')).toEqual({ vOut: '005000000000001' });
    expect(() => reads('$User.Title')).toThrow('reference to $User.Title');
    expect(() => reads('$Profile.Name')).toThrow('reference to $Profile.Name');
  });
});
