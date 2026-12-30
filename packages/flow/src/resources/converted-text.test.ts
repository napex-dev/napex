import { Decimal, boolean, dateValue, datetimeValue, decimal, findField, getField, integer, ref, setField, setParent, sobjectOf, temporalOf, timeValue, type ApexObject, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import type { FlowHost } from '../running/host.ts';
import { assign, fakeFlows, flow, record, reference, sobjectNamed, startAt } from '../running/fake-flow-host.ts';

const target = sobjectNamed('Target__c', [], {
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Text__c', type: 'textarea' },
    { name: 'Pick__c', type: 'picklist' },
    { name: 'Lookup__c', type: 'reference' },
    { name: 'Count__c', type: 'int' },
    { name: 'Day__c', type: 'date' },
    { name: 'Stamp__c', type: 'datetime' },
    { name: 'At__c', type: 'time' },
    { name: 'Sum__c', type: 'double', scale: 2 },
    { name: 'Done__c', type: 'boolean' },
  ],
}) as SObjectDescribe;

const holds = (name: string, dataType: string, more = '') => `<variables><name>${name}</name><dataType>${dataType}</dataType><isCollection>false</isCollection><isInput>true</isInput><isOutput>true</isOutput>${more}</variables>`;
const row = (name: string) => holds(name, 'SObject', '<objectType>Target__c</objectType>');
const number = (text: string): Value => decimal(Decimal.parse(text));
const fieldOf = (r: unknown, name: string): Value => getField(sobjectOf(r as ApexObject)!, findField(target, name)!);
const plain = (v: Value) => (v as { v: unknown } | null)?.v ?? null;

const assigned = (field: string, source: string, value: string, inputs: Record<string, Value>, host: Partial<FlowHost> = {}): Value =>
  fieldOf(fakeFlows([flow('Writes', row('vRow') + source + assign('Put', `vRow.${field}`, value) + startAt('Put'))], host, [target]).invoke({ vRow: ref(record(target)), ...inputs }).vRow, field);

const given = (dataType: string, value: Value, field = 'Text__c', { scale, ...host }: Partial<FlowHost> & { scale?: number } = {}) =>
  assigned(field, holds('vIn', dataType, scale === undefined ? '' : `<scale>${scale}</scale>`), reference('vIn'), value === null ? {} : { vIn: value }, host);

const from = (field: string, value: Value, to = 'Text__c') => {
  const source = record(target);
  if (value !== null) setField(sobjectOf(source)!, findField(target, field)!, value);
  return assigned(to, row('vFrom'), reference(`vFrom.${field}`), { vFrom: ref(source) });
};

const user = (locale: string, language = 'en_US', zone = 'GMT'): Partial<FlowHost> => ({ userLocale: () => ({ locale, language }), timeZone: () => zone });
const MARCH_10 = 20_522;
const day = (offset = 0) => dateValue(MARCH_10 + offset);
const moment = (hour: number, offset = 0) => datetimeValue((MARCH_10 + offset) * 86_400_000 + hour * 3_600_000);

describe('a number in a text field', () => {
  it.each([['1234567.891', 2, '1,234,567.89'], ['0.135', 2, '0.14'], ['-2.5', 0, '-3'], ['-0.004', 2, '-0.00'], ['12', 5, '12.00000']])('of a variable has the scale of the variable: %s at %i', (value, scale, text) => {
    expect(plain(given('Number', number(value), 'Text__c', { scale }))).toBe(text);
    expect(plain(given('Currency', number(value), 'Text__c', { scale }))).toBe(text.replace(/^-?/, '$&$$'));
  });

  it.each([['1234.50', '1,234.5'], ['1234.00', '1,234'], ['0.0025', '0.002'], ['0.0015', '0.002'], ['-1234567.125', '-1,234,567.125']])('of a record field has three decimals at most: %s', (value, text) => {
    expect(plain(from('Sum__c', number(value)))).toBe(text);
  });

  it('of a whole number field and of a literal is written as a field is', () => {
    expect(plain(from('Count__c', integer(1234)))).toBe('1,234');
    expect(plain(assigned('Text__c', '', '<numberValue>12.50</numberValue>', {}))).toBe('12.5');
  });

  it.each([['da_DK', '1.234.567,50'], ['de_CH', '1’234’567.50'], ['en_IN', '12,34,567.50']])('has the separators of the locale %s, and a currency has not', (locale, text) => {
    expect(plain(given('Number', number('1234567.5'), 'Text__c', { scale: 2, ...user(locale) }))).toBe(text);
    expect(plain(given('Currency', number('1234567.5'), 'Text__c', { scale: 2, ...user(locale) }))).toBe('$1,234,567.50');
  });

  it('stops with a Gap for another locale, another currency and a variable with no scale', () => {
    expect(() => given('Number', number('1'), 'Text__c', { scale: 2, ...user('sv_SE') })).toThrow('flow Writes.Put: the text of a Decimal for a user of the locale sv_SE');
    expect(() => given('Currency', number('1'), 'Text__c', { scale: 2, companyCurrency: () => 'DKK' })).toThrow('in the currency DKK');
    expect(() => given('Number', number('1'))).toThrow('with no scale');
  });
});

describe('a date in a text field', () => {
  it.each([['en_US', 'en_US', 'March 10, 2026'], ['en_US', 'fr', 'mars 10, 2026'], ['da_DK', 'da', '10. marts 2026'], ['fr_FR', 'en_US', '10 March 2026'], ['ja_JP', 'ja', '2026年3月10日'], ['en_US', 'da', 'marts 10, 2026']])('is written by the locale %s with the month of the language %s', (locale, language, text) => {
    expect(plain(given('Date', day(), 'Text__c', user(locale, language)))).toBe(text);
  });

  it.each([['en_US', 'America/Los_Angeles', '3/9/2026, 10:00 PM'], ['da_DK', 'Europe/Copenhagen', '10.03.2026 06.00'], ['en_IN', 'Asia/Kolkata', '10/03/2026, 10:30 am']])('with a time is written in the zone of the user of %s', (locale, zone, text) => {
    expect(plain(given('DateTime', moment(5), 'Text__c', user(locale, 'en_US', zone)))).toBe(text);
  });

  it.each([['da', 'august'], ['de', 'August'], ['fr', 'août']])('has the month names of the language %s', (language, name) => {
    expect(plain(given('Date', day(153), 'Text__c', user('en_GB', language)))).toBe(`10 ${name} 2026`);
  });

  it.each([
    ['ja_JP', '2026年3月4日', '2026/03/04 9:00', '2026/03/04 15:00'],
    ['en_IN', '4 March 2026', '04/03/2026, 9:00 am', '04/03/2026, 3:00 pm'],
    ['en_CA', 'March 4, 2026', '2026-03-04, 9:00 a.m.', '2026-03-04, 3:00 p.m.'],
    ['de_CH', '4. March 2026', '04.03.2026, 09:00', '04.03.2026, 15:00'],
  ])('writes a day below 10 and both halves of the day in %s', (locale, date, morning, afternoon) => {
    const written = [given('Date', day(-6), 'Text__c', user(locale)), ...[9, 15].map((hour) => given('DateTime', moment(hour, -6), 'Text__c', user(locale)))];
    expect(written.map(plain)).toEqual([date, morning, afternoon]);
  });

  it('stops with a Gap for a month name and a time no recording shows', () => {
    expect(() => given('Date', day(), 'Text__c', user('en_GB', 'es'))).toThrow('the name of month 3 in the language es');
    expect(() => given('DateTime', datetimeValue(-3_000_000_000_000), 'Text__c', user('en_US', 'en_US', 'America/New_York'))).toThrow('before 1900');
  });
});

describe('other values in a text field', () => {
  it.each(['Text__c', 'Pick__c', 'Lookup__c'])('writes a checkbox as true or false to %s', (field) => {
    expect([plain(given('Boolean', boolean(true), field)), plain(given('Boolean', boolean(false), field)), given('Boolean', null, field)]).toEqual(['true', 'false', null]);
  });

  it('writes nothing for a checkbox field that is not set', () => {
    expect([from('Done__c', null), plain(from('Done__c', boolean(false)))]).toEqual([null, 'false']);
  });

  it('refuses a time, as the org does', () => {
    expect(() => from('At__c', timeValue(0))).toThrow('Value of class com.force.swag.soap.Time is not a ValueType: STRING');
  });

  it('adds the same text to what the field holds', () => {
    const add = `<assignments><name>Put</name><assignmentItems><assignToReference>vRow.Text__c</assignToReference><operator>Add</operator><value>${reference('vIn')}</value></assignmentItems></assignments>`;
    const out = fakeFlows([flow('Adds', row('vRow') + holds('vIn', 'Date') + add + startAt('Put'))], {}, [target]).invoke({ vRow: ref(record(target, { Text__c: 'on ' })), vIn: day() });
    expect(plain(fieldOf(out.vRow, 'Text__c'))).toBe('on March 10, 2026');
  });
});

describe('adding to a text', () => {
  const add = (to: string, value: string) => `<assignments><name>Put</name><assignmentItems><assignToReference>${to}</assignToReference><operator>Add</operator><value>${reference(value)}</value></assignmentItems></assignments>`;
  const adds = (to: string, value: string, inputs: Record<string, Value>) =>
    fakeFlows([flow('Adds', row('vRow') + row('vFrom') + holds('vOut', 'String') + holds('vIn', 'Date') + add(to, value) + startAt('Put'))], {}, [target]).invoke(inputs);

  it('leaves what a field holds when nothing is added, and makes an empty field the empty text', () => {
    expect(plain(fieldOf(adds('vRow.Text__c', 'vIn', { vRow: ref(record(target, { Text__c: 'on ' })) }).vRow, 'Text__c'))).toBe('on ');
    expect(plain(fieldOf(adds('vRow.Text__c', 'vFrom.At__c', { vRow: ref(record(target)), vFrom: ref(record(target)) }).vRow, 'Text__c'))).toBe('');
  });

  it('gives a text variable the text of a record field, and stops with a Gap for a date variable', () => {
    const source = record(target);
    setField(sobjectOf(source)!, findField(target, 'Sum__c')!, number('1234.50'));
    expect(adds('vOut', 'vFrom.Sum__c', { vFrom: ref(source) }).vOut).toBe('1,234.5');
    expect(() => adds('vOut', 'vIn', { vIn: day() })).toThrow('assignment operator Add on vOut, a Date on a null');
  });
});

describe('a literal in a record element, for a text field', () => {
  const make = (element: string, value: string) =>
    fakeFlows([flow('Makes', `<${element}><name>Do</name><object>Target__c</object><inputAssignments><field>Text__c</field><value>${value}</value></inputAssignments></${element}>` + startAt('Do'))], {}, [target]);

  it.each(['<numberValue>4321.5</numberValue>', '<dateValue>2027-09-02</dateValue>'])('leaves the field empty in Create Records: %s', (value) => {
    const flows = make('recordCreates', value);
    flows.invoke();
    expect(fieldOf(flows.saved[0]!.rows[0], 'Text__c')).toBeNull();
  });

  it('stops with a Gap for a checkbox', () => {
    expect(() => make('recordCreates', '<booleanValue>true</booleanValue>').invoke()).toThrow('booleanValue for the text field Text__c');
  });
});

describe('a field of the parent of a record variable', () => {
  const child = sobjectNamed('Child__c', [], { fields: [{ name: 'Id', type: 'id' }, { name: 'Parent__c', type: 'reference', referenceTo: ['Target__c'], relationshipName: 'Parent__r' }] }) as SObjectDescribe;
  const reads = (source: ApexObject) =>
    fakeFlows([flow('Reads', row('vRow') + holds('vFrom', 'SObject', '<objectType>Child__c</objectType>') + assign('Put', 'vRow.Text__c', reference('vFrom.Parent__r.Sum__c')) + startAt('Put'))], {}, [target, child]).invoke({ vRow: ref(record(target)), vFrom: ref(source) });

  it('is read from the parent set in memory, and is a Gap when none is', () => {
    const [source, parent] = [record(child), record(target)];
    setField(sobjectOf(parent)!, findField(target, 'Sum__c')!, number('-4.50'));
    expect(() => reads(source)).toThrow('a relationship of vFrom (vFrom.Parent__r.Sum__c)');
    setParent(sobjectOf(source)!, findField(child, 'Parent__c')!, ref(parent));
    expect(plain(fieldOf(reads(source).vRow, 'Text__c'))).toBe('-4.5');
  });
});

describe('a value in a field of another type', () => {
  it.each([['13.9', 13], ['-2.9', -2], ['2147483648', -2147483648], ['99999999999', 1215752191]])('cuts %s to a whole number of 32 bits', (value, whole) => {
    expect(given('Number', number(value), 'Count__c')).toEqual(integer(whole));
  });

  it('makes a date midnight in GMT, and a date with a time its day in GMT', () => {
    expect(temporalOf(given('Date', day(), 'Stamp__c', user('en_US', 'en_US', 'Asia/Tokyo')))).toEqual(temporalOf(moment(0)));
    expect(temporalOf(given('DateTime', moment(23), 'Day__c', user('en_US', 'en_US', 'Asia/Tokyo')))).toEqual(temporalOf(day()));
  });

  it('holds the text of a value in a Time field', () => {
    expect(plain(given('Number', number('5'), 'At__c', { scale: 2 }))).toBe('5.00');
  });
});
