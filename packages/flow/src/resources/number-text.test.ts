import { describe, expect, it } from 'vitest';
import { Decimal, decimal, double, integer, long, type Value } from '@napex/apex-model';
import { atDeclaredScale, givenByApex, heldByFlow, isTextOnly, numberText, sameText, savedField, sum, withoutText } from './number-text.ts';

const number = (text: string): Value => decimal(Decimal.parse(text));
const field = (text: string, scale = 2) => savedField(number(text), scale);

describe('the text of a number', () => {
  it.each<[string, Value]>([
    ['5', integer(5)],
    ['10000000', long(10_000_000n)],
    ['10000000.00', number('10000000.00')],
  ])('given by Apex is as given: %s', (text, value) => {
    expect(numberText(givenByApex(value))).toBe(text);
  });

  it.each([
    ['5.00', '5'],
    ['0.50', '0.5'],
    ['10000000', '1.0E+7'],
    ['-10000000', '-1.0E+7'],
    ['12345678', '12345678'],
    ['10000000.5', '10000000.5'],
    ['0.001', '0.001'],
  ])('held by the flow as %s is the shortest one: %s', (literal, text) => {
    expect(numberText(heldByFlow(number(literal), literal))).toBe(text);
  });

  it('read at a declared scale has all its decimals', () => {
    expect(['5', '1.5', '10000000'].map((text) => numberText(field(text)))).toEqual(['5.00', '1.50', '10000000.00']);
  });

  it('is unknown where no recording gives it', () => {
    const unknown = [number('5.0'), givenByApex(double(5)), heldByFlow(number('0.0001'), '0.0001'), field('1.234'), atDeclaredScale(number('5'), undefined), sameText(field('1.25'), number('1.25'), 1), withoutText(field('5'))];
    expect(unknown.map(numberText)).toEqual(unknown.map(() => undefined));
  });
});

describe('a sum', () => {
  it('of what a flow holds and a field is known as text only, with the scale both the field and the variable declare', () => {
    const total = sum(heldByFlow(number('0.0'), '0'), field('1.5'), 2)!;
    expect([numberText(total), isTextOnly(total)]).toEqual(['1.50', true]);
  });

  it.each<[string, Value, Value, number]>([
    ['a null', null, field('5'), 2],
    ['a literal added', field('5'), heldByFlow(number('1'), '1'), 2],
    ['a formula added', heldByFlow(number('0'), '0'), atDeclaredScale(number('2'), 2), 2],
    ['a variable that holds the field added', heldByFlow(number('0'), '0'), sameText(field('5'), number('5'), 2), 2],
    ['a variable of another scale', heldByFlow(number('0'), '0'), field('5'), 3],
  ])('with %s is not recorded', (_, before, after, scale) => {
    expect(sum(before, after, scale)).toBeUndefined();
  });
});
