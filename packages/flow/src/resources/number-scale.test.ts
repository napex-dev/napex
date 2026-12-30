import { Decimal, decimal, double, integer, type SObjectDescribe, type Value } from '@napex/apex-model';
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

describe('the scale of a number (case core/227)', () => {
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

  it.each([['3', '3.0'], ['3.00', '3.0'], ['3.250', '3.25']])('of the literal %s is %s', (written, stored) => {
    expect(seen([flow('Pass', see(`<numberValue>${written}</numberValue>`) + startAt('See'))], {}).values).toEqual([stored]);
  });

  it('stops with a Gap for a literal whose printed form no recording holds', () => {
    expect(() => seen([flow('Pass', see('<numberValue>10000000</numberValue>') + startAt('See'))], {})).toThrow('flow Pass.See: the number 10000000 as a value');
  });
});

it('a record variable given $Record holds a copy, which a later write to $Record leaves alone (case dml/1185)', () => {
  const object = sobjectNamed('Widget__c', ['Tag__c', 'Kept__c']) as SObjectDescribe;
  const variable = '<variables><name>vRow</name><dataType>SObject</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>false</isOutput><objectType>Widget__c</objectType></variables>';
  const steps = assign('Copy', 'vRow', reference('$Record'), 'Write') + assign('Write', '$Record.Tag__c', literal('new'), 'Keep') + assign('Keep', '$Record.Kept__c', reference('vRow.Tag__c'));
  const saved = record(object, { Tag__c: 'old' });
  fakeFlows([flow('Copies', variable + steps + recordStart('Copy', 'RecordBeforeSave'))], {}, [object]).save([saved], { phase: 'before', object });
  expect([read(saved, 'Tag__c'), read(saved, 'Kept__c')]).toEqual(['new', 'old']);
});
