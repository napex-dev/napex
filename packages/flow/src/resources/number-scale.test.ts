import { Decimal, decimal, double, integer, long, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { assign, fakeFlows, flow, literal, read, record, recordStart, reference, sobjectNamed, startAt, to } from '../running/fake-flow-host.ts';

const number = (text: string): Value => decimal(Decimal.parse(text));
const textOf = (v: Value) => String((v as { v: unknown }).v);
const holds = (name: string) => `<variables><name>${name}</name><dataType>Number</dataType><isCollection>false</isCollection><isInput>true</isInput><isOutput>true</isOutput><scale>2</scale></variables>`;
const see = (value: string) => `<actionCalls><name>See</name><actionName>See</actionName><actionType>apex</actionType><inputParameters><name>value</name><value>${value}</value></inputParameters></actionCalls>`;

function seen(definitions: Parameters<typeof fakeFlows>[0], inputs: Record<string, Value>) {
  const values: string[] = [];
  const call = (requests: ReadonlyMap<string, Value>[]) => requests.map((r) => (values.push(textOf(r.get('value')!)), new Map<string, Value>()));
  const out = fakeFlows(definitions, { invocable: () => ({ inputs: [{ name: 'value', required: false }], call }) as never }).invoke(inputs);
  return { values, out };
}

describe('the scale of a number (cases core/227, 229-232)', () => {
  it.each<[string, Value, string, string]>([
    ['an Integer', integer(3), '3', '3.0'],
    ['a Double', double(3), '3.0', '3.0'],
    ['a Decimal with zeros at the end', number('3.00'), '3.00', '3.0'],
    ['a Decimal of more decimals than the variable', number('1.255'), '1.255', '1.255'],
  ])('is kept for an action and shortened for Apex, for %s', (_, given, action, apex) => {
    const { values, out } = seen([flow('Pass', holds('vIn') + see(reference('vIn')) + startAt('See'))], { vIn: given });
    expect([values, String(out.vIn)]).toEqual([[action], apex]);
  });

  it('is kept into a subflow and back', () => {
    const child = flow('Child', holds('vIn') + see(reference('vIn')) + startAt('See'));
    const input = `<inputAssignments><name>vIn</name><value>${reference('vIn')}</value></inputAssignments><outputAssignments><assignToReference>vBack</assignToReference><name>vIn</name></outputAssignments>`;
    const parent = flow('Parent', holds('vIn') + holds('vBack') + `<subflows><name>Call</name><flowName>Child</flowName>${input}${to('See')}</subflows>` + see(reference('vBack')) + startAt('Call'));
    expect(seen([parent, child], { vIn: number('3.00') }).values).toEqual(['3.00', '3.00']);
  });

  it.each([['3', '3.0'], ['3.00', '3.0'], ['3.250', '3.25'], ['10000000', '1.0E+7'], ['123456789', '123456789'], ['0.0005', '0.00050']])('of the literal %s is %s', (written, stored) => {
    expect(seen([flow('Pass', see(`<numberValue>${written}</numberValue>`) + startAt('See'))], {}).values).toEqual([stored]);
  });

  const starts = (written: string, value = `<numberValue>${written}</numberValue>`) => `<variables><name>vStart</name><dataType>Number</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>true</isOutput><scale>4</scale><value>${value}</value></variables>`;

  it.each([['0', '0', '0.0'], ['3.00', '3', '3.0'], ['3.250', '3.25', '3.25']])('of the default %s has no zeros at the end: %s', (written, held, apex) => {
    const { values, out } = seen([flow('Pass', starts(written) + see(reference('vStart')) + startAt('See'))], {});
    expect([values, String(out.vStart)]).toEqual([[held], apex]);
  });

  it.each([['10', '10.0'], ['10000000', '1.0E+7'], ['0.0005', '0.00050']])('of the default %s is unrecorded: Apex reads it, and an action that would see it stops', (written, apex) => {
    expect(String(seen([flow('Pass', starts(written))], {}).out.vStart)).toBe(apex);
    expect(() => seen([flow('Pass', starts(written) + see(reference('vStart')) + startAt('See'))], {})).toThrow('flow Pass.See: the scale of the number passed to value');
  });

  it('of a sum with an unrecorded one is unrecorded too, unless the other number has more decimals', () => {
    const add = (more: string) => holds('vIn') + starts('10') + `<assignments><name>Put</name><assignmentItems><assignToReference>vIn</assignToReference><operator>Add</operator><value>${reference('vStart')}</value></assignmentItems>${to('See')}</assignments>` + see(reference(more)) + startAt('Put');
    expect(seen([flow('Pass', add('vIn'))], { vIn: number('3.00') }).values).toEqual(['13.00']);
    expect(() => seen([flow('Pass', add('vIn'))], { vIn: integer(3) })).toThrow('the scale of the number passed to value');
  });

  it('of an unrecorded one stops in a field of a record variable, and in a saved field with fewer decimals than it may have (case dml/1160)', () => {
    const object = sobjectNamed('Widget__c', [], { fields: [{ name: 'Id', type: 'id' }, { name: 'Whole__c', type: 'double', scale: 0 }, { name: 'Fine__c', type: 'double', scale: 2 }] }) as SObjectDescribe;
    const save = (target: string, more = '') => {
      const saved = record(object);
      fakeFlows([flow('Writes', starts('10') + more + assign('Put', target, reference('vStart')) + recordStart('Put', 'RecordBeforeSave'))], {}, [object]).save([saved], { phase: 'before', object });
      return textOf(read(saved, 'Fine__c') === null ? null : { t: 'Decimal', v: read(saved, 'Fine__c') as Decimal });
    };
    const row = '<variables><name>vRow</name><dataType>SObject</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>false</isOutput><objectType>Widget__c</objectType></variables>';
    expect(save('$Record.Fine__c')).toBe('10');
    expect(() => save('$Record.Whole__c')).toThrow('the scale of the number a flow writes to the field Whole__c');
    expect(() => save('vRow.Fine__c', row)).toThrow('the scale of the number a flow writes to the field Fine__c');
  });

  it.each<[string, Value, string]>([
    ['a Long', long(5n), holds('vIn') + see(reference('vIn'))],
    ['a default that names a variable', integer(3), holds('vIn') + starts('', reference('vIn')) + see(reference('vStart'))],
  ])('of %s stops where it would be seen', (_, given, body) => {
    expect(() => seen([flow('Pass', body + startAt('See'))], { vIn: given })).toThrow('the scale of the number passed to value');
  });
});

describe('a number variable in a text template (cases core/229-232)', () => {
  const said = (given: Value, scale: number | undefined, dataType = 'Number', locale = 'en_US') => {
    const variable = `<variables><name>vIn</name><dataType>${dataType}</dataType><isCollection>false</isCollection><isInput>true</isInput><isOutput>false</isOutput>${scale === undefined ? '' : `<scale>${scale}</scale>`}</variables>`;
    const text = '<variables><name>vText</name><dataType>String</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>true</isOutput></variables><textTemplates><name>T</name><text>[{!vIn}]</text></textTemplates>';
    return fakeFlows([flow('Says', variable + text + assign('Put', 'vText', reference('T')) + startAt('Put'))], { userLocale: () => ({ locale, language: 'en_US' }) }).invoke(given === null ? {} : { vIn: given }).vText;
  };

  it.each<[Value, number, string]>([
    [integer(10000000), 2, '[10,000,000.00]'],
    [double(0.0005), 10, '[0.0005000000]'],
    [number('-0.0005'), 2, '[-0.00]'],
    [number('0'), 10, '[0.0000000000]'],
    [number('0.555'), 2, '[0.56]'],
    [null, 2, '[]'],
  ])('is written at the scale of the variable, with commas: %o', (given, scale, text) => {
    expect(said(given, scale)).toBe(text);
  });

  it('stops with a Gap for what no recording holds', () => {
    expect(() => said(number('0.125'), 2)).toThrow('halfway between two of its scale');
    expect(() => said(integer(3), undefined)).toThrow('a number with no scale');
    expect(() => said(integer(3), 2, 'Currency')).toThrow('a Currency');
    expect(() => said(integer(3), 2, 'Number', 'da_DK')).toThrow('for a user of the locale da_DK');
    expect(said(integer(3), 0, 'Number', 'da_DK')).toBe('[3]');
  });
});

it('a record variable given another holds a copy, which a write to either leaves alone (case dml/1223)', () => {
  const object = sobjectNamed('Widget__c', ['Tag__c']) as SObjectDescribe;
  const row = (name: string) => `<variables><name>${name}</name><dataType>SObject</dataType><isCollection>false</isCollection><isInput>true</isInput><isOutput>true</isOutput><objectType>Widget__c</objectType></variables>`;
  const twin = record(object, { Tag__c: 'twin' });
  const out = fakeFlows([flow('Copies', row('vRow') + row('vTwin') + assign('Copy', 'vRow', reference('vTwin')) + startAt('Copy'))], {}, [object]).invoke({ vTwin: { t: 'Ref', v: twin } });
  expect([out.vTwin === twin, out.vRow === twin, read(out.vRow as typeof twin, 'Tag__c')]).toEqual([true, false, 'twin']);
});

it('a record variable given $Record holds a copy, which a later write to $Record leaves alone (case dml/1222)', () => {
  const object = sobjectNamed('Widget__c', ['Tag__c', 'Kept__c']) as SObjectDescribe;
  const variable = '<variables><name>vRow</name><dataType>SObject</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>false</isOutput><objectType>Widget__c</objectType></variables>';
  const steps = assign('Copy', 'vRow', reference('$Record'), 'Write') + assign('Write', '$Record.Tag__c', literal('new'), 'Keep') + assign('Keep', '$Record.Kept__c', reference('vRow.Tag__c'));
  const saved = record(object, { Tag__c: 'old' });
  fakeFlows([flow('Copies', variable + steps + recordStart('Copy', 'RecordBeforeSave'))], {}, [object]).save([saved], { phase: 'before', object });
  expect([read(saved, 'Tag__c'), read(saved, 'Kept__c')]).toEqual(['new', 'old']);
});
