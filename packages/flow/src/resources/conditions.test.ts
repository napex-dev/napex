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

describe('dates, date-times and null', () => {
  const day = (iso: string): Value => dateValue(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
  const moment = (iso: string): Value => datetimeValue(Date.parse(iso));
  const operators = ['EqualTo', 'NotEqualTo', 'GreaterThan', 'LessThan', 'GreaterThanOrEqualTo', 'LessThanOrEqualTo'];
  const holding = (leftType: string, rightType: string, left: Value, right: Value) =>
    operators.filter((operator) => started(decided(operator, 'vLeft', reference('vRight'), variable('vLeft', leftType, 'input') + variable('vRight', rightType, 'input')), { vLeft: left, vRight: right }));
  const same = ['EqualTo', 'GreaterThanOrEqualTo', 'LessThanOrEqualTo'];
  const greater = ['NotEqualTo', 'GreaterThan', 'GreaterThanOrEqualTo'];
  const less = ['NotEqualTo', 'LessThan', 'LessThanOrEqualTo'];

  it.each<[string, string, string, Value, Value, string[]]>([
    ['one day', 'Date', 'Date', day('2026-03-10'), day('2026-03-10'), same],
    ['a later instant', 'DateTime', 'DateTime', moment('2026-03-10T09:00:00Z'), moment('2026-03-10T00:00:00Z'), greater],
    ['a day and its midnight in GMT', 'Date', 'DateTime', day('2026-03-10'), moment('2026-03-10T00:00:00Z'), same],
    ['a day and a later instant of it', 'Date', 'DateTime', day('2026-03-10'), moment('2026-03-10T09:00:00Z'), less],
    ['a null and a day', 'Date', 'Date', null, day('2026-03-10'), less],
    ['an instant and a null', 'DateTime', 'DateTime', moment('2026-03-10T00:00:00Z'), null, greater],
    ['two null days', 'Date', 'Date', null, null, same],
    ['a null and a number', 'Number', 'Number', null, integer(2), less],
  ])('order %s', (_, leftType, rightType, left, right, held) => {
    expect(holding(leftType, rightType, left, right)).toEqual(held);
  });

  it.each<[string, Value, boolean]>([
    ['a day', day('2026-03-10'), false],
    ['a null', null, true],
  ])('see whether %s is blank', (_, value, blank) => {
    const met = (wanted: boolean) => started(decided('IsBlank', 'vDay', `<booleanValue>${wanted}</booleanValue>`, variable('vDay', 'Date', 'input')), { vDay: value });
    expect([met(true), met(false)]).toEqual([blank, !blank]);
  });

  it('are a gap against a text, and so is a null', () => {
    const met = (left: Value) => started(decided('GreaterThan', 'vDay', reference('vText'), variable('vDay', 'Date', 'input') + text), { vDay: left, vText: string('a') });
    expect(() => met(day('2026-03-10'))).toThrow('condition GreaterThan on a Ref and a String');
    expect(() => met(null)).toThrow('condition GreaterThan on a String');
  });
});
