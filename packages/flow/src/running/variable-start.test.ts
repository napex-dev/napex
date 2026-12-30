import { integer, string, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { assign, fakeFlows, flow, literal, reference, startAt, to, variable } from './fake-flow-host.ts';

const held = (name: string, dataType: string, value: string, more = '') => `<variables><name>${name}</name><dataType>${dataType}</dataType><isCollection>false</isCollection><isInput>false</isInput><isOutput>true</isOutput>${more}<value>${value}</value></variables>`;
const run = (body: string, inputs: Record<string, Value> = {}) => fakeFlows([flow('Starts', body)]).invoke(inputs);

describe('a default that names another resource', () => {
  it('rounds half up to the scale of the variable it starts (case core/212)', () => {
    const out = run(held('vCut', 'Number', reference('vHalf'), '<scale>0</scale>') + held('vHalf', 'Number', '<numberValue>2.5</numberValue>', '<scale>1</scale>'));
    expect(String(out.vCut)).toBe('3.0');
  });

  it.each([
    ['a formula', held('vOut', 'String', reference('f'))],
    ['a field', held('vOut', 'String', literal('{!$Record.Name}'))],
    ['a resource of another type', held('vOut', 'String', literal('{!vOn}')) + held('vOn', 'Boolean', '<booleanValue>true</booleanValue>')],
  ])('stops with a Gap for %s', (_, body) => {
    expect(() => run(body)).toThrow('flow Starts.vOut: the default value of a String variable');
  });
});

it.each(['Number', 'Currency'])('a %s default with more decimals than the variable holds stops with a Gap, which no org deploys', (type) => {
  expect(() => run(held('vOut', type, '<numberValue>1.75</numberValue>', '<scale>0</scale>'))).toThrow(`flow Starts.vOut: the default value of a ${type} variable`);
});

it('a Number default whose extra decimals are zeros starts the variable, as the org deploys it', () => {
  expect(String(run(held('vOut', 'Number', '<numberValue>1.00</numberValue>', '<scale>0</scale>')).vOut)).toBe('1.0');
});

it('a collection default stops with a Gap, which no org deploys', () => {
  const body = '<variables><name>vOut</name><dataType>String</dataType><isCollection>true</isCollection><isInput>false</isInput><isOutput>true</isOutput><value><stringValue>a</stringValue></value></variables>';
  expect(() => run(body)).toThrow('flow Starts.vOut: the default value of a String collection');
});

it('a Number input past the recorded whole numbers is taken as the org converts it (case core/214)', () => {
  const body = '<variables><name>vIn</name><dataType>Number</dataType><isCollection>false</isCollection><isInput>true</isInput><isOutput>true</isOutput></variables>';
  expect(String(run(body, { vIn: integer(10000000) }).vIn)).toBe('1.0E+7');
});

describe('a default of ten million or more', () => {
  const large = '<numberValue>12345678.00</numberValue>';
  const own = (type: string) => held('vBig', type, large).replace('<isOutput>true', '<isOutput>false');
  const decide = `<decisions><name>Which</name><rules><name>Yes</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>vIn</leftValueReference><operator>StartsWith</operator><rightValue>${reference('vBig')}</rightValue></conditions>${to('Then')}</rules></decisions>`;
  const texts = variable('vIn', 'String', 'input') + variable('vOut', 'String', 'output');

  it('of a Number variable is compared as text (case dml/1220)', () => {
    expect(run(texts + own('Number') + decide + assign('Then', 'vOut', literal('met')) + startAt('Which'), { vIn: string('12345678.0') }).vOut).toBe('met');
  });

  it.each([
    ['a Number that Apex reads', held('vBig', 'Number', large)],
    ['a Currency that Apex reads', held('vBig', 'Currency', large)],
    ['a Currency', own('Currency')],
    ['a Number that another default names', own('Number') + held('vBig2', 'Number', reference('vBig'))],
  ])('stops with a Gap for %s', (_, body) => {
    expect(() => run(body)).toThrow(/flow Starts\.vBig2?: the default value of a (Number|Currency) variable/);
  });

  it('stops with a Gap when it is assigned to an output', () => {
    expect(() => run(own('Number') + variable('vOut', 'Number', 'output') + assign('Put', 'vOut', reference('vBig')) + startAt('Put'))).toThrow('flow Starts.Put: reading vBig');
  });
});

describe('a number constant', () => {
  const five = '<constants><name>FIVE</name><dataType>Number</dataType><value><numberValue>5.00</numberValue></value></constants>';
  const decide = `<decisions><name>Which</name><rules><name>Yes</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>vIn</leftValueReference><operator>StartsWith</operator><rightValue>${reference('FIVE')}</rightValue></conditions>${to('Then')}</rules></decisions>`;

  it('is compared as text (case dml/1218)', () => {
    const body = five + variable('vIn', 'String', 'input') + variable('vOut', 'String', 'output') + decide + assign('Then', 'vOut', literal('met')) + startAt('Which');
    expect(run(body, { vIn: string('5x') }).vOut).toBe('met');
  });

  it('stops with a Gap when it is assigned to an output', () => {
    expect(() => run(five + variable('vOut', 'Number', 'output') + assign('Put', 'vOut', reference('FIVE')) + startAt('Put'))).toThrow('flow Starts.Put: reference to FIVE');
  });
});
