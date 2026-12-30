import { describe, expect, it } from 'vitest';
import { sobjectOf, string, type ApexObject, type FlowFormula } from '@napex/apex-model';
import { assign, fakeFlows, flow, literal, read as fieldOf, record, recordStart, reference, sobjectNamed, startAt, to, variable } from '../running/fake-flow-host.ts';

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

describe('a parent field of $Record__Prior', () => {
  const boxed = sobjectNamed('Widget__c', ['Tag__c'], { fields: [{ name: 'Id', type: 'id' }, { name: 'Tag__c', type: 'string' }, { name: 'Box__c', type: 'reference', referenceTo: ['Box__c'], relationshipName: 'Box__r' }] });
  const box = sobjectNamed('Box__c');
  const body = (path: string) => recordStart('Put', 'RecordBeforeSave') + assign('Put', '$Record.Tag__c', reference(path));
  const asked: FlowFormula[] = [];
  const flows = (path: string) => fakeFlows([flow('Reads', body(path))], { evaluateFormula: (f) => (asked.push(f), string('old')) }, [boxed, box]);

  it('is read off the record as it was before the save', () => {
    const [now, prior] = [record(boxed, { Box__c: 'b2' }), record(boxed, { Box__c: 'b1' })];
    flows('$Record__Prior.Box__r.Name').save([now], { object: boxed, event: 'update', phase: 'before', rows: [{ record: now, prior }] });
    expect(fieldOf(now, 'Tag__c')).toBe('old');
    expect(asked.map((f) => [f.expression, f.object?.name, f.record === prior])).toEqual([['{!$Record.Box__r.Name}', 'Widget__c', true]]);
  });

  it('stops on a new record, which no recording covers', () => {
    const row = record(boxed, {});
    expect(() => flows('$Record__Prior.Box__r.Name').save([row], { object: boxed, phase: 'before' })).toThrow('in a save that makes the record');
  });

  it('stops after a save that saves the old parent too, and reads it before the save', () => {
    const row = sobjectNamed('Widget__c', [], { fields: [{ name: 'Id', type: 'id' }, { name: 'Tag__c', type: 'string' }, { name: 'Boss__c', type: 'reference', referenceTo: ['Widget__c'], relationshipName: 'Boss__r' }] });
    const rows = () => [{ record: record(row, { Id: 'w1', Boss__c: 'w2' }), prior: record(row, { Id: 'w1', Boss__c: 'w2' }) }, { record: record(row, { Id: 'w2' }), prior: record(row, { Id: 'w2' }) }];
    const run = (phase: 'before' | 'after') => fakeFlows([flow('Reads', recordStart('Put', 'RecordAfterSave') + assign('Put', 'vOut', reference('$Record__Prior.Boss__r.Tag__c')) + variable('vOut'))], { evaluateFormula: (f) => string(f.expression.includes('.Id') ? 'w2' : 'old') }, [row]).save([], { object: row, event: 'update', phase, rows: rows() });
    expect(() => run('after')).toThrow('after a save that saves that parent too');
    expect(run('before')).toEqual([]);
  });
});

describe('a value with an input mode beside it', () => {
  const runs = (value: string) => fakeFlows([flow('Reads', startAt('Read') + assign('Read', 'vOut', value) + variable('vIn', 'String', 'input') + variable('vOut', 'String', 'output'))]).invoke({ vIn: string('given') });
  const mode = (name: string) => `<inputConfiguratorMode>${name}</inputConfiguratorMode>`;

  it('is read as without it, in front of the value or behind it', () => {
    expect(runs(mode('Custom') + literal('made'))).toEqual({ vOut: 'made' });
    expect(runs(mode('Resource') + reference('vIn'))).toEqual({ vOut: 'given' });
    expect(runs(reference('vIn') + mode('Resource'))).toEqual({ vOut: 'given' });
  });

  it('stops for a mode no recording covers, wherever it stands', () => {
    expect(() => runs(mode('Formula') + reference('vIn'))).toThrow('inputConfiguratorMode as a value');
    expect(() => runs(reference('vIn') + mode('Formula'))).toThrow('inputConfiguratorMode as a value');
  });
});
