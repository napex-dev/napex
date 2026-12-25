import { describe, it, expect } from 'vitest';
import { evaluateFormula } from '../index.ts';

const of = (formula: string, record: Record<string, string | number | null> = {}) => evaluateFormula(formula, { record });
const typed = (formula: string, record: Record<string, string | number | null> = {}) =>
  evaluateFormula(formula, { record }, {
    treatBlanksAsZeroes: false,
    schema: [
      { name: 'Text', type: 'string' },
      { name: 'Other', type: 'string' },
      { name: 'Count', type: 'int' },
      { name: 'One', type: 'picklist' },
      { name: 'Many', type: 'multipicklist' },
    ],
  });

describe('ROUND (cases formulaeval/023, 029)', () => {
  it.each([
    ['ROUND(1.0049999999999, 2)', 1],
    ['ROUND(1.005, 2)', 1.01],
    ['ROUND(-1.005, 2)', -1.01],
    ['ROUND(-1.0049999999999, 2)', -1],
    ['ROUND(2.675, 2)', 2.68],
    ['ROUND(-0.5, 0)', -1],
    ['ROUND(0.4999999999999999, 0)', 0],
    ['ROUND(1250, -2)', 1300],
    ['ROUND(-1250, -2)', -1300],
    ['ROUND(-1235, -1)', -1240],
    ['ROUND(15, -1)', 20],
    ['ROUND(100, -2)', 100],
    ['ROUND(50, -2)', 0],
    ['ROUND(-50, -2)', 0],
    ['ROUND(9, -1)', 0],
    ['ROUND(123.456, 1.9)', 123.5],
  ])('%s is %d', (formula, value) => {
    expect(of(formula)).toBe(value);
  });

  it.each(['0.49999999999999999999', '1.00499999999999999999', '100000000000000.005'])('refuses the literal %s, which a double does not hold', (literal) => {
    expect(() => of(`ROUND(${literal}, 2)`)).toThrow('a number literal with more digits than a double holds');
  });
});

describe('TEXT of a number (cases formulaeval/024, 030)', () => {
  it.each([
    ['TEXT(0.0000001)', '0.0000001'],
    ['TEXT(0.0000000001)', '0.0000000001'],
    ['TEXT(-0.00000012345)', '-0.00000012345'],
    ['TEXT(1000000000000000000000000000000)', '1000000000000000000000000000000'],
    ['TEXT(-1000000000000000000000000000000)', '-1000000000000000000000000000000'],
    ['TEXT(10 ^ -10)', '0.0000000001'],
    ['TEXT(1.50)', '1.5'],
    ['TEXT(1 / 8)', '0.125'],
    ['TEXT(-0.0)', '0'],
  ])('%s is %s', (formula, text) => {
    expect(of(formula)).toBe(text);
  });

  it.each(['TEXT(1 / 3)', 'TEXT(2 / 3)', 'TEXT(1 / 7000000)'])('%s stops, the org computing more digits', (formula) => {
    expect(() => of(formula)).toThrow('TEXT of a number with more than 15 significant digits');
  });
});

describe('CASE and = (cases formulaeval/025, 028)', () => {
  const ten = 'TIMEVALUE("10:00:00.000")';

  it('matches equal Time values', () => {
    expect(of(`CASE(${ten}, ${ten}, "match", "other")`)).toBe('match');
  });

  it.each([
    ['CASE(Text, "", "match", "other")', 'match'],
    ['CASE(Text, NULL, "match", "other")', 'match'],
    ['CASE("", Text, "match", "other")', 'match'],
    ['CASE(Text, Other, "match", "other")', 'match'],
    ['CASE(Text, "x", "match", "other")', 'other'],
    ['CASE(Count, NULL, "match", "other")', 'other'],
    ['CASE(Count, Count, "match", "other")', 'other'],
    ['CASE(TIMEVALUE(Text), TIMEVALUE(Text), "match", "other")', 'other'],
    ['CASE(TIMEVALUE(Text), NULL, "match", "other")', 'other'],
    ['CASE(DATEVALUE(Text), DATEVALUE(Text), "match", "other")', 'other'],
    ['IF(TIMEVALUE(Text) = TIMEVALUE(Text), "equal", "not")', 'not'],
    ['IF(Count = NULL, "equal", "not")', 'not'],
    ['IF(NULL = NULL, "equal", "not")', 'not'],
    ['IF("" = NULL, "equal", "not")', 'equal'],
    ['CASE(NULL, "", "match", "other")', 'other'],
    ['IF(Count <> NULL, "differ", "not")', 'not'],
    ['IF(Count <> Count, "differ", "not")', 'not'],
    ['IF(Text = Other, "equal", "not")', 'equal'],
    ['IF(Text <> Other, "differ", "not")', 'not'],
  ])('with blanks, %s is %s', (formula, value) => {
    expect(typed(formula, { Text: null, Other: null, Count: null })).toBe(value);
  });

  it.each([
    ['CASE(1, "1", "a", "b")', "Incorrect parameter type for function 'CASE()'. Expected Number, received Text"],
    [`CASE(${ten}, DATE(2024,1,1), "a", "b")`, "Incorrect parameter type for function 'CASE()'. Expected Time, received Date"],
    ['CASE(TRUE, TRUE, "a", "b")', "Incorrect argument type for function 'CASE()'. "],
    ['1 = "1"', "Incorrect parameter type for operator '='. Expected Number, received Text"],
    ['"1" <> 1', "Incorrect parameter type for operator '<>'. Expected Text, received Number"],
    ['DATE(2024,1,1) = DATETIMEVALUE("2024-01-01 00:00:00")', "Incorrect parameter type for operator '='. Expected Date, received Date/Time"],
    ['TRUE = "true"', "Incorrect parameter type for operator '='. Expected Boolean, received Text"],
  ])('refuses %s', (formula, message) => {
    expect(() => of(formula)).toThrow(message);
  });
});

describe('INCLUDES (cases formulaeval/026, 031)', () => {
  it('matches a multi-select value whatever its case', () => {
    expect(typed('INCLUDES(Many, "red")', { Many: 'Red;Blue' })).toBe(true);
  });

  it('refuses a single-select picklist', () => {
    expect(() => typed('INCLUDES(One, "Go")', { One: 'Go' })).toThrow('Field one is a picklist field');
  });

  it.each(['INCLUDES(Text, "A")', 'INCLUDES("Red;Blue", "Red")'])('refuses %s', (formula) => {
    expect(() => typed(formula, { Text: 'Acme' })).toThrow("Incorrect parameter type for function 'INCLUDES()'. Expected Picklist, received Text");
  });
});

describe('a quotient that does not end (case formulaeval/033)', () => {
  it.each(['TEXT(1 / 3 * 3)', '1 / 3 * 3 = 1', '1 / 3 * 3 < 1', '1 / 49 * 49 = 1', '1 / 3 = 0.333333333333333', 'TEXT(1 / 3 + 1 / 3 + 1 / 3)', 'ROUND(1 / 3 * 1.5, 0)'])('stops %s, which a double would answer otherwise or cannot tell', (formula) => {
    expect(() => of(formula)).toThrow(/a double holds|significant digits|on the half/);
  });

  it.each([
    ['TEXT(ROUND(1 / 3 * 3, 0))', '1'],
    ['TEXT(ROUND(2 / 3, 5))', '0.66667'],
    ['TEXT(1 / 8)', '0.125'],
    ['1 / 3 > 0.3', true],
    ['1 / 4 = 0.25', true],
    ['0.1 + 0.2 = 0.3', true],
  ] as const)('answers %s', (formula, value) => {
    expect(of(formula)).toBe(value);
  });
});
