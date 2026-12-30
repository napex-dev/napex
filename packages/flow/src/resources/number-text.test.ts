import { describe, expect, it } from 'vitest';
import { Decimal, decimal, double, integer, long, type Value } from '@napex/apex-model';
import { atDeclaredScale, givenByApex, heldByFlow, numberText, sameText, savedField, sumText, withoutText } from './number-text.ts';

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

describe('the text of a sum', () => {
  const held = heldByFlow(number('0'), '0');

  it('of what a flow holds and a field has the scale both the field and the variable declare', () => {
    expect(numberText(sumText(held, field('1.5'), number('1.5'), 2))).toBe('1.50');
  });

  it.each<[string, Value, Value, number]>([
    ['a null', null, field('5'), 2],
    ['a literal added', field('5'), heldByFlow(number('1'), '1'), 2],
    ['a formula added', held, atDeclaredScale(number('2'), 2), 2],
    ['a variable that holds the field added', held, sameText(field('5'), number('5'), 2), 2],
    ['a variable of another scale', held, field('5'), 3],
    ['a sum added to', sumText(held, field('5'), number('5'), 2), field('5'), 2],
  ])('with %s is not recorded', (_, before, after, scale) => {
    expect(numberText(sumText(before, after, number('6'), scale))).toBeUndefined();
  });

  it('is not recorded for a copy', () => {
    const total = sumText(held, field('5'), number('5'), 2);
    expect(numberText(sameText(total, total, 2))).toBeUndefined();
  });
});
