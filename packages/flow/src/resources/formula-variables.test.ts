import { describe, expect, it } from 'vitest';
import { Decimal, decimal, dateValue, string, type Value } from '@napex/apex-model';
import { unbuiltSteps } from '../running/unbuilt-steps.ts';
import { assign, fakeFlows, flow, listValue, reference, startAt, textsGiven, variable } from '../running/fake-flow-host.ts';

const formula = (dataType: string, expression: string, name = 'fx') => `<formulas><name>${name}</name><dataType>${dataType}</dataType><expression>${expression}</expression></formulas>`;
const list = '<variables><name>vTexts</name><dataType>String</dataType><isCollection>true</isCollection><isInput>true</isInput></variables>';
const loop = (next: string) => `<loops><name>L</name><collectionReference>vTexts</collectionReference><iterationOrder>Asc</iterationOrder><nextValueConnector><targetReference>${next}</targetReference></nextValueConnector></loops>`;
const out = variable('vOut', 'String', 'output');

const reads = (variables: string, fx: string, inputs: Record<string, Value> = {}) =>
  fakeFlows([flow('Reads', variables + out + fx + assign('Put', 'vOut', reference('fx')) + startAt('Put'))], { evaluateFormula: textsGiven }).invoke(inputs);

function unbuilt(body: string) {
  const def = flow('Reads', body);
  return unbuiltSteps(new Map([['reads', def]]), def).map(({ step, reason }) => ({ step, reason }));
}

describe('a variable in a formula', () => {
  it.each([
    ['Number', 'Number', decimal(Decimal.parse('12.5'))],
    ['Number', 'String', decimal(Decimal.parse('12.5'))],
    ['Date', 'DateTime', dateValue(20522)],
    ['String', 'String', string('')],
  ])('hands a %s variable to a %s formula, filled or empty', (dataType, result, value) => {
    const vIn = variable('vIn', dataType, 'input');
    expect(reads(vIn, formula(result, '{!vIn}'), { vIn: value })).toEqual({ vOut: expect.stringContaining('"vin":') });
    expect(reads(vIn, formula(result, '{!vIn}'))).toEqual({ vOut: dataType === 'String' ? '{"vin":""}' : '{"vin":null}' });
  });

  it('is a Gap in a formula with BEGINS when the text is empty, which an org answers with no value', () => {
    const body = variable('vIn', 'String', 'input') + out + formula('String', 'IF(BEGINS({!vIn}, "a"), "y", "n")') + assign('Put', 'vOut', reference('fx')) + startAt('Put');
    expect(() => fakeFlows([flow('Reads', body)], { evaluateFormula: textsGiven }).invoke()).toThrow('formula fx with BEGINS and vin, which holds no text');
  });

  it.each([
    ['Number', 'Boolean'],
    ['Number', 'Currency'],
    ['Date', 'Date'],
    ['Date', 'String'],
    ['Currency', 'Number'],
    ['DateTime', 'DateTime'],
    ['Boolean', 'String'],
  ])('is a Gap for a %s variable in a %s formula', (dataType, result) => {
    expect(unbuilt(variable('vIn', dataType, 'input') + out + formula(result, '{!vIn}') + assign('Put', 'vOut', reference('fx')) + startAt('Put'))).toEqual([{ step: 'Put', reason: 'formula fx reading vIn' }]);
  });
});

describe('a loop over texts in a formula', () => {
  const over = (body: string, first: string) => fakeFlows([flow('Loops', list + out + body + startAt(first))], { evaluateFormula: textsGiven }).invoke({ vTexts: listValue([string('a'), null]) });
  const each = formula('String', '{!L}') + loop('In') + assign('In', 'vOut', reference('fx'), 'L').replace('>Assign<', '>Add<');

  it('reads the current item, and an item that is null as empty text', () => {
    expect(over(each, 'L')).toEqual({ vOut: '{"l":"a"}{"l":""}' });
  });

  it('is a Gap outside the loop', () => {
    expect(() => over(each + assign('Before', 'vOut', reference('fx')), 'Before')).toThrow('formula fx reading L outside its loop');
  });

  it('is a Gap in a formula that gives no text', () => {
    expect(unbuilt(list + out + formula('Number', 'LEN({!L})') + loop('In') + assign('In', 'vOut', reference('fx')) + startAt('L'))).toEqual([{ step: 'In', reason: 'formula fx reading L' }]);
  });
});
