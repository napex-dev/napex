import { describe, expect, it } from 'vitest';
import { sobjectOf, string, type ApexObject } from '@napex/apex-model';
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

describe('a lookup assigned on a record variable that holds no record', () => {
  const assigned = (given: string, value = 'vId') => {
    const body = startAt('Set') + assign('Set', 'vRow.OwnerId', reference(value)) + variable('vId', 'String', 'input') + '<constants><name>Empty</name><dataType>String</dataType><value><stringValue></stringValue></value></constants><variables><name>vRow</name><dataType>SObject</dataType><objectType>Owned__c</objectType><isOutput>true</isOutput></variables>';
    const out = fakeFlows([flow('Starts', body)], {}, [owned, user]).invoke({ vId: string(given) }).vRow!;
    return sobjectOf(out as ApexObject)!.fields.get('ownerid')?.value;
  };

  it('starts a record that holds exactly what was assigned', () => {
    expect(assigned('')).toEqual(string(''));
    expect(assigned('nope')).toEqual(string('nope'));
    expect(assigned('', 'Empty')).toEqual(string(''));
  });
});

describe('Create Records of a record variable', () => {
  it('stops at an empty OwnerId', () => {
    const body = startAt('Set') + assign('Set', 'vRow.OwnerId', reference('vId'), 'Make') + variable('vId', 'String', 'input') + '<recordCreates><name>Make</name><inputReference>vRow</inputReference></recordCreates><variables><name>vRow</name><dataType>SObject</dataType><objectType>Owned__c</objectType></variables>';
    expect(() => fakeFlows([flow('Makes', body)], {}, [owned, user]).invoke({ vId: string('') })).toThrow('Create Records of a record whose OwnerId is empty');
  });
});
