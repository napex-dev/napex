import { describe, expect, it } from 'vitest';
import { NotImplementedError, findField, ref, setField, sobjectOf, string, type ApexObject, type Value } from '@napex/apex-model';
import { fakeFlows, flow, listValue, read, record, startAt, variable, widget } from '../../running/fake-flow-host.ts';

const idOf = (v: Value) => read((v as { v: ApexObject }).v, 'Id');
const saving = {
  save: (_: string, rows: ApexObject[]) => (rows.forEach((row, i) => setField(sobjectOf(row)!, findField(widget, 'Id')!, string(`a0${i}`))), []),
};
const creates = (collection: boolean) =>
  fakeFlows([flow('Creates', `${variable('vIn', 'SObject', 'input', collection)}<recordCreates><name>C</name><inputReference>vIn</inputReference></recordCreates>${startAt('C')}`.replace('<isInput>true</isInput>', '<isInput>true</isInput><isOutput>true</isOutput><objectType>Widget__c</objectType>'))], saving);

const refusing = (refused: number[]) => ({
  save: () => refused.map((index) => ({ index, code: 'REQUIRED_FIELD_MISSING', message: 'Required' })),
});
const caught = (refused: number[]) =>
  fakeFlows([flow('Caught', `${variable('vIn', 'SObject', 'input', true)}<recordCreates><name>C</name><inputReference>vIn</inputReference><faultConnector><targetReference>F</targetReference></faultConnector></recordCreates><assignments><name>F</name></assignments>${startAt('C')}`)], refusing(refused));
const two = () => listValue([ref(record(widget)), ref(record(widget))]);

describe('a failed Create Records of a list with a fault path', () => {
  it.each([[[1]], [[0, 1]]])('is a gap, whether the org refuses %j of two', (refused) => {
    expect(() => caught(refused).start({ vIn: two() })).toThrow(NotImplementedError);
  });
});

describe('Create Records of what Apex passed in', () => {
  it('gives the Id to the flow’s own record', () => {
    const given = record(widget);
    const out = creates(false).start({ vIn: ref(given) }).get('vin')!;
    expect([idOf(ref(given)), idOf(out)]).toEqual([null, 'a00']);
  });

  it('leaves the flow’s record as it was when the save fails', () => {
    const given = ref(record(widget));
    const refused = fakeFlows([flow('Refused', `${variable('vIn', 'SObject', 'input').replace('<isOutput>false', '<isOutput>true')}<recordCreates><name>C</name><inputReference>vIn</inputReference><faultConnector><targetReference>F</targetReference></faultConnector></recordCreates><assignments><name>F</name></assignments>${startAt('C')}`)], refusing([0]));
    expect((refused.start({ vIn: given }).get('vin') as { v: ApexObject }).v).toBe((given as { v: ApexObject }).v);
  });

  it('gives the flow a new list of new records', () => {
    const rows = [record(widget), record(widget)];
    const given = listValue(rows.map(ref));
    const out = creates(true).start({ vIn: given }).get('vin') as { v: { native: { items: Value[] } } };
    expect(out).not.toBe(given);
    expect(rows.map((row) => idOf(ref(row)))).toEqual([null, null]);
    expect(out.v.native.items.map(idOf)).toEqual(['a00', 'a01']);
  });
});

describe('Create and Delete Records of no record', () => {
  const run = (element: 'recordCreates' | 'recordDeletes') => {
    const counted: number[] = [];
    const xml = `${variable('vIn', 'SObject', 'input', true)}<${element}><name>C</name><inputReference>vIn</inputReference></${element}>${startAt('C')}`;
    const { start } = fakeFlows([flow('Empty', xml)], { countDml: (rows: number) => void counted.push(rows), runningTest: () => true });
    return { counted, start };
  };

  it('counts one DML row for the create', () => {
    const { counted, start } = run('recordCreates');
    start({ vIn: listValue([]) });
    expect(counted).toEqual([1]);
  });

  it('fails the delete and counts nothing', () => {
    const { counted, start } = run('recordDeletes');
    expect(() => start({})).toThrow('No records in Salesforce match your delete criteria.');
    expect(counted).toEqual([]);
  });
});

describe('Create Records of the record a subflow stored', () => {
  it('gives that record its Id, so that the next pass does not insert it as a new one', () => {
    const child = flow('Child', startAt('Say') + '<assignments><name>Say</name><assignmentItems><assignToReference>out.Name</assignToReference><operator>Assign</operator><value><stringValue>made</stringValue></value></assignmentItems></assignments><variables><name>out</name><dataType>SObject</dataType><objectType>Widget__c</objectType><isOutput>true</isOutput></variables>');
    const body = `${startAt('Sub')}<subflows><name>Sub</name><flowName>Child</flowName><storeOutputAutomatically>true</storeOutputAutomatically><connector><targetReference>Each</targetReference></connector></subflows><loops><name>Each</name><collectionReference>vTexts</collectionReference><nextValueConnector><targetReference>C</targetReference></nextValueConnector></loops><recordCreates><name>C</name><inputReference>Sub.out</inputReference><connector><targetReference>Each</targetReference></connector></recordCreates>${variable('vTexts', 'String', 'input', true)}`;
    const before: unknown[] = [];
    fakeFlows([flow('Main', body), child], { save: (_, rows) => (before.push(...rows.map((row) => read(row, 'Id'))), saving.save('', rows)) }).invoke({ vTexts: listValue([string('a'), string('b')]) });
    expect(before).toEqual([null, 'a00']);
  });
});
