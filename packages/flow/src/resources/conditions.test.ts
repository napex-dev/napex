import { describe, expect, it } from 'vitest';
import { boolean, dateValue, datetimeValue, decimal, Decimal, string, type Value } from '@napex/apex-model';
import { assign, fakeFlows, flow, listValue, literal, reference, startAt, to, variable } from '../running/fake-flow-host.ts';

const decided = (operator: string, left: string, right: string, variables: string, first = 'Check', extra = '') =>
  flow(
    'Decides',
    `${startAt(first)}${extra}<decisions><name>Check</name><rules><name>Met</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>${left}</leftValueReference><operator>${operator}</operator><rightValue>${right}</rightValue></conditions>${to('Say')}</rules></decisions>${assign('Say', 'vOut', literal('met'))}${variables}${variable('vOut', 'String', 'output')}`,
  );
const text = variable('vText', 'String', 'input');
const integer = (v: number): Value => ({ t: 'Integer', v });

const started = (definition: ReturnType<typeof flow>, inputs: Record<string, Value>): boolean => (fakeFlows([definition]).start(inputs).get('vout') ?? null) !== null;

describe('Starts With and Ends With', () => {
  const met = (operator: string, left: Value, part: Value, type = 'String') =>
    started(decided(operator, 'vText', reference('vPart'), text + variable('vPart', type, 'input')), { vText: left, vPart: part });

  it.each<[string, Value, Value, boolean, boolean]>([
    ['another letter case', string('ÆBxÆB'), string('æb'), true, true],
    ['an empty part', string(''), string(''), true, true],
    ['a null text', null, string(''), false, false],
    ['a null part', string('ab'), null, false, false],
    ['a longer part', string('ab'), string('abc'), false, false],
  ])('compare %s', (_, left, part, starts, ends) => {
    expect([met('StartsWith', left, part), met('EndsWith', left, part)]).toEqual([starts, ends]);
  });

  it.each<[string, string, Value]>([
    ['5', 'Number', integer(5)],
    ['5.00', 'Number', decimal(Decimal.parse('5.00'))],
    ['-0.5', 'Currency', decimal(Decimal.parse('-0.5'))],
    ['TRUE', 'Boolean', boolean(true)],
    ['2024-01-05', 'Date', dateValue(19727)],
    ['2024-01-05T18:30:00Z', 'DateTime', datetimeValue(Date.UTC(2024, 0, 5, 18, 30, 0, 123))],
  ])('write a value that is no text as %s', (written, type, part) => {
    expect([met('StartsWith', string(written), part, type), met('EndsWith', string(written), part, type)]).toEqual([true, true]);
  });

});

describe('Is Empty', () => {
  const met = (items: Value, wanted: Value) =>
    started(decided('IsEmpty', 'vTexts', reference('vFlag'), variable('vTexts', 'String', 'input', true) + variable('vFlag', 'Boolean', 'input')), { vTexts: items, vFlag: wanted });

  it.each<[string, Value, boolean]>([
    ['null', null, true],
    ['no item', listValue([]), true],
    ['one null', listValue([null]), false],
  ])('sees a collection of %s', (_, items, empty) => {
    expect([met(items, boolean(true)), met(items, boolean(false)), met(items, null)]).toEqual([empty, !empty, false]);
  });

  it('is a gap for a text', () => {
    expect(() => started(decided('IsEmpty', 'vText', '<booleanValue>true</booleanValue>', text), { vText: string('a') })).toThrow('condition IsEmpty on a String');
  });
});
