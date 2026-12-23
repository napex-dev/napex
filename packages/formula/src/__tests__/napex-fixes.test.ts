// Napex's changes to the vendored evaluator: decimal arithmetic, blanks, REVERSE (see VENDORED.md).
import { describe, it, expect } from 'vitest';
import { evaluateFormula, markDateTime, type FormulaRecord } from '../index.ts';

const ev = (formula: string, record: FormulaRecord = {}, options = {}) => evaluateFormula(formula, { record }, options);

describe('decimal arithmetic', () => {
  it('adds, subtracts and multiplies exactly', () => {
    expect(ev('0.1 + 0.2 = 0.3')).toBe(true);
    expect(ev('0.1 + 0.2')).toBe(0.3);
    expect(ev('0.3 - 0.1')).toBe(0.2);
    expect(ev('0.1 * 3')).toBe(0.3);
    expect(ev('1.1 * 1.1')).toBe(1.21);
    expect(ev('3 * 1.1 = 3.3')).toBe(true);
  });

  it('reads field values as the decimals they print as', () => {
    expect(ev('Price__c * Qty__c', { Price__c: 19.99, Qty__c: 3 })).toBe(59.97);
    expect(ev('A__c + B__c', { A__c: 1e21, B__c: 1 })).toBe(1e21 + 1);
    expect(ev('A__c * B__c', { A__c: 1.5e-10, B__c: 2 })).toBe(3e-10);
  });

  it('takes MOD exactly, with the sign of the dividend', () => {
    expect(ev('MOD(5.5, 0.1)')).toBe(0);
    expect(ev('MOD(7.5, 2)')).toBe(1.5);
    expect(ev('MOD(-7, 3)')).toBe(-1);
  });
});

describe('blank fields', () => {
  const schema = [
    { name: 'N__c', type: 'double' as const },
    { name: 'C__c', type: 'currency' as const },
    { name: 'S__c', type: 'string' as const },
    { name: 'D__c', type: 'date' as const },
  ];

  it('reads a blank number field as 0 when blanks are zeroes', () => {
    expect(ev('N__c + 1', { N__c: null }, { schema, treatBlanksAsZeroes: true })).toBe(1);
    expect(ev('C__c * 2', {}, { schema, treatBlanksAsZeroes: true })).toBe(0);
  });

  it('keeps a blank number field blank when blanks are blanks', () => {
    expect(ev('N__c + 1', { N__c: null }, { schema, treatBlanksAsZeroes: false })).toBe(null);
    expect(ev('ISBLANK(N__c)', { N__c: null }, { schema, treatBlanksAsZeroes: false })).toBe(true);
  });

  it('zeroes only number fields', () => {
    expect(ev('ISBLANK(S__c)', { S__c: null }, { schema, treatBlanksAsZeroes: true })).toBe(true);
    expect(ev('ISBLANK(D__c)', { D__c: null }, { schema, treatBlanksAsZeroes: true })).toBe(true);
  });

  it('gives blank for date arithmetic with a blank operand', () => {
    const now = new Date(Date.UTC(2026, 11, 19, 12));
    expect(ev('TODAY() - D__c', { D__c: null }, { schema, now })).toBe(null);
    expect(ev('D__c - TODAY()', { D__c: null }, { schema, now })).toBe(null);
    expect(ev('D__c + 7', { D__c: null }, { schema })).toBe(null);
    expect(ev('TODAY() + N__c', { N__c: null }, { schema, now, treatBlanksAsZeroes: false })).toBe(null);
    expect(ev('TODAY() - D__c > 7', { D__c: null }, { schema, now })).toBe(null);
  });
});

describe('REVERSE', () => {
  it('reverses text by code point', () => {
    expect(ev('REVERSE("abc")')).toBe('cba');
    expect(ev('REVERSE("a😀b")')).toBe('b😀a');
    expect(ev('REVERSE(S__c)', { S__c: null })).toBe(null);
  });

  it('splits a name on its last space, as a last-name formula field does', () => {
    const last = 'RIGHT(Name, LEN(Name) - FIND(" ", Name, LEN(Name) - FIND(" ", REVERSE(Name), 1) + 1))';
    expect(ev(last, { Name: 'Anne Marie Hansen' })).toBe('Hansen');
  });
});

describe('dates in the user\'s time zone', () => {
  // Paris in winter: UTC+1.
  const localDate = (d: Date) => {
    const local = new Date(d.getTime() + 3600000);
    return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
  };
  const late = markDateTime(new Date(Date.UTC(2026, 11, 31, 23, 30)));

  it('takes the date of a Datetime in the user\'s zone, and its time of day in GMT', () => {
    expect(ev('DATEVALUE(At__c)', { At__c: late }, { localDate })).toEqual(new Date(Date.UTC(2027, 0, 1)));
    expect(ev('MONTH(DATEVALUE(At__c))', { At__c: late }, { localDate })).toBe(1);
    expect(ev('HOUR(TIMEVALUE(At__c))', { At__c: late }, { localDate })).toBe(23);
    expect(ev('DATEVALUE(At__c)', { At__c: late })).toEqual(new Date(Date.UTC(2026, 11, 31)));
  });

  it('gives TODAY() as the user\'s date', () => {
    expect(ev('TODAY()', {}, { localDate, now: late })).toEqual(new Date(Date.UTC(2027, 0, 1)));
  });
});
