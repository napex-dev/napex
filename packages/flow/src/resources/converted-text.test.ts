import { Decimal, boolean, dateValue, datetimeValue, decimal, findField, getField, integer, ref, setField, setParent, sobjectOf, string, temporalOf, timeValue, type ApexObject, type FlowFormula, type SObjectDescribe, type Value } from '@napex/apex-model';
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

  it.each([
    ['en_IN', 'da', '10/03/2026, 9:00 AM', '10/03/2026, 3:00 PM'],
    ['en_US', 'es', undefined, '3/10/2026, 3:00 p.\u00a0m.'],
    ['en_CA', 'fr', undefined, '2026-03-10, 3:00 PM'],
    ['en_US', 'da', undefined, undefined],
  ])('writes the halves of the day by the locale %s and the language %s, and stops where no recording shows one', (locale, language, morning, afternoon) => {
    for (const [hour, text] of [[9, morning], [15, afternoon]] as const) {
      const write = () => plain(given('DateTime', moment(hour), 'Text__c', user(locale, language)));
      if (text === undefined) expect(write).toThrow(`in the locale ${locale} and the language ${language}`);
      else expect(write()).toBe(text);
    }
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
  const literals = [['<numberValue>4321.5</numberValue>', '4,321.5'], ['<dateValue>2027-09-02</dateValue>', 'September 2, 2027'], ['<dateTimeValue>2027-09-02T15:30:00.000Z</dateTimeValue>', '9/2/2027, 3:30 PM'], ['<booleanValue>true</booleanValue>', 'true']] as const;
  const assigns = (value: string) => `<inputAssignments><field>Text__c</field><value>${value}</value></inputAssignments>`;
  const update = (value: string, triggerType: string) =>
    flow('Updates', `<recordUpdates><name>Do</name><inputReference>$Record</inputReference>${assigns(value)}</recordUpdates>` + startAt('Do', `<object>Target__c</object><recordTriggerType>CreateAndUpdate</recordTriggerType><triggerType>${triggerType}</triggerType>`));

  it.each(literals)('leaves the field empty in Create Records: %s', (value) => {
    const flows = fakeFlows([flow('Makes', `<recordCreates><name>Do</name><object>Target__c</object>${assigns(value)}</recordCreates>` + startAt('Do'))], {}, [target]);
    flows.invoke();
    expect(fieldOf(flows.saved[0]!.rows[0], 'Text__c')).toBeNull();
  });

  it.each(literals)('leaves the field empty in Update Records by filters: %s', (value) => {
    const filter = '<filterLogic>and</filterLogic><filters><field>Text__c</field><operator>EqualTo</operator><value><stringValue>was</stringValue></value></filters>';
    const flows = fakeFlows([flow('Updates', `<recordUpdates><name>Do</name><object>Target__c</object>${filter}${assigns(value)}</recordUpdates>` + startAt('Do'))], { queryMany: () => [[record(target, { Text__c: 'was' })]] }, [target]);
    flows.invoke();
    expect(fieldOf(flows.saved[0]!.rows[0], 'Text__c')).toBeNull();
  });

  it.each(literals)('is written as text to the record a before-save flow runs for: %s', (value, text) => {
    const saving = record(target);
    fakeFlows([update(value, 'RecordBeforeSave')], {}, [target]).save([saving], { object: target, phase: 'before' });
    expect(plain(fieldOf(saving, 'Text__c'))).toBe(text);
  });

  it('stops with a Gap in an after-save update of the triggering record', () => {
    expect(() => fakeFlows([update(literals[0][0], 'RecordAfterSave')], {}, [target]).save([record(target)], { object: target })).toThrow('numberValue for the text field Text__c in an after-save update of $Record');
  });
});

describe('a text variable', () => {
  const puts = (value: string, more = '', inputs: Record<string, Value> = {}, host: Partial<FlowHost> = {}) =>
    fakeFlows([flow('Holds', holds('vText', 'String') + holds('vOut', 'String') + more + assign('Put', 'vText', value, 'Next') + `<assignments><name>Next</name><assignmentItems><assignToReference>vOut</assignToReference><operator>Add</operator><value>${reference('vText')}</value></assignmentItems></assignments>` + startAt('Put'))], host, [target]).invoke(inputs);

  it.each([
    ['Number', number('-8765.4321'), '-8,765.43'], ['Currency', number('8765.4'), '$8,765.40'], ['Date', day(), 'March 10, 2026'], ['DateTime', moment(13), '3/10/2026, 1:00 PM'], ['Boolean', boolean(false), 'false'],
  ] as const)('holds the text of an assigned %s, which a later element reads', (dataType, value, text) => {
    const scale = dataType === 'Number' || dataType === 'Currency' ? '<scale>2</scale>' : '';
    expect(puts(reference('vIn'), holds('vIn', dataType, scale), { vIn: value })).toMatchObject({ vText: text, vOut: text });
  });

  it.each([['<numberValue>77</numberValue>', '77'], ['<dateValue>2029-12-01</dateValue>', 'December 1, 2029'], ['<booleanValue>true</booleanValue>', 'true']])('holds the text of a literal: %s', (value, text) => {
    expect(puts(value)).toMatchObject({ vText: text, vOut: text });
  });

  it('refuses a Time field, as a text field does', () => {
    const source = record(target);
    setField(sobjectOf(source)!, findField(target, 'At__c')!, timeValue(0));
    expect(() => puts(reference('vFrom.At__c'), row('vFrom'), { vFrom: ref(source) })).toThrow('Value of class com.force.swag.soap.Time is not a ValueType: STRING');
  });

  it('of a subflow takes the text of a number, and a Picklist variable stops with a Gap', () => {
    const calls = (dataType: string, value: Value = number('1234.5')) => {
      const child = flow('Child', holds('vIn', dataType) + holds('vOut', 'String') + assign('Put', 'vOut', reference('vIn')) + startAt('Put'));
      const call = `<subflows><name>Call</name><flowName>Child</flowName><inputAssignments><name>vIn</name><value>${reference('vNum')}</value></inputAssignments><outputAssignments><assignToReference>vText</assignToReference><name>vOut</name></outputAssignments></subflows>`;
      return fakeFlows([flow('Parent', holds('vNum', 'Number', '<scale>2</scale>') + holds('vText', 'String') + call + startAt('Call')), child]).invoke({ vNum: value });
    };
    expect(calls('String').vText).toBe('1,234.50');
    expect(() => calls('Picklist')).toThrow('a Decimal given to the Picklist variable vIn');
    expect(() => calls('String', null)).toThrow('an empty value given to the text variable vIn of a subflow');
  });
});

describe('a number formula', () => {
  const formula = (name: string, dataType: string, expression: string) => `<formulas><name>${name}</name><dataType>${dataType}</dataType><expression>${expression}</expression><scale>2</scale></formulas>`;
  const result = (text: string): Partial<FlowHost> => ({ evaluateFormula: () => number(text) });

  it.each(['Number', 'Currency'])('is rounded at its own scale, and so is a %s formula it reads', (dataType) => {
    const asked: FlowFormula[] = [];
    assigned('Sum__c', formula('Fx', dataType, '{!Gx} * 100') + formula('Gx', dataType, '0 - 0.003'), reference('Fx'), {}, { evaluateFormula: (f) => (asked.push(f), number('0')) });
    expect(asked[0]).toMatchObject({ expression: 'ROUND({!Gx} * 100, 2)', formulas: { gx: 'ROUND(0 - 0.003, 2)' } });
  });

  it('has the decimals of its scale in a field, and not in a variable', () => {
    expect(String(plain(assigned('Sum__c', formula('Fx', 'Number', '5 / 2'), reference('Fx'), {}, result('2.5'))))).toBe('2.50');
    const holding = flow('Holds', holds('vNum', 'Number', '<scale>4</scale>') + formula('Fx', 'Number', '5 / 2') + assign('Put', 'vNum', reference('Fx')) + startAt('Put'));
    expect(String(fakeFlows([holding], result('2.5')).invoke().vNum)).toBe('2.5');
  });

  it.each([['Number', '[3.00]'], ['Currency', '[$3.00]']])('is written in a text template as in a text field: %s', (dataType, text) => {
    const template = '<textTemplates><name>Tx</name><isViewedAsPlainText>true</isViewedAsPlainText><text>[{!Fx}]</text></textTemplates>';
    const write = (host: Partial<FlowHost>) => plain(assigned('Text__c', formula('Fx', dataType, '3') + template, reference('Tx'), {}, { ...result('3'), ...host }));
    expect(write({})).toBe(text);
    expect(() => write(user('da_DK'))).toThrow('the formula Fx in a text template, for a user of the locale da_DK');
  });
});

describe('a field of the parent of a record variable', () => {
  const child = sobjectNamed('Child__c', [], { fields: [{ name: 'Id', type: 'id' }, { name: 'Parent__c', type: 'reference', referenceTo: ['Target__c'], relationshipName: 'Parent__r' }] }) as SObjectDescribe;
  const parentKey = findField(child, 'Parent__c')!;
  const reads = (field: string, source: ApexObject | null, to = 'Text__c', evaluateFormula: FlowHost['evaluateFormula'] = () => string('found by Id')) =>
    plain(fieldOf(fakeFlows([flow('Reads', row('vRow') + holds('vFrom', 'SObject', '<objectType>Child__c</objectType>') + assign('Put', `vRow.${to}`, reference(`vFrom.Parent__r.${field}`)) + startAt('Put'))], { evaluateFormula }, [target, child]).invoke({ vRow: ref(record(target)), vFrom: source && ref(source) }).vRow, to));
  const childOf = (parent: ApexObject): ApexObject => {
    const source = record(child);
    setParent(sobjectOf(source)!, parentKey, ref(parent));
    return source;
  };

  it('is read from the parent set in memory', () => {
    const parent = record(target);
    setField(sobjectOf(parent)!, findField(target, 'Sum__c')!, number('-4.50'));
    expect(reads('Sum__c', childOf(parent))).toBe('-4.5');
  });

  it('is nothing for no record and for no parent', () => {
    expect([reads('Text__c', null), reads('Text__c', record(child))]).toEqual([null, null]);
  });

  it('stops the flow for a saved record with no parent, as the org does', () => {
    expect(() => reads('Text__c', record(child, { Id: 'a01000000000002AAA' }))).toThrow("The flow failed to access the value for vFrom.Parent__r.Text__c because it hasn't been set or assigned.");
  });

  it('stops with a Gap for a saved record whose lookup was set to null', () => {
    const source = record(child, { Id: 'a01000000000002AAA' });
    setField(sobjectOf(source)!, parentKey, null);
    expect(() => reads('Text__c', source)).toThrow('an empty lookup of a saved record (vFrom.Parent__r.Text__c) that was queried or set to null');
  });

  it('stops with a Gap for a saved record with no parent in a record element', () => {
    const create = `<recordCreates><name>Do</name><object>Target__c</object><inputAssignments><field>Text__c</field><value>${reference('vFrom.Parent__r.Text__c')}</value></inputAssignments></recordCreates>`;
    const flows = fakeFlows([flow('Makes', holds('vFrom', 'SObject', '<objectType>Child__c</objectType>') + create + startAt('Do'))], {}, [target, child]);
    expect(() => flows.invoke({ vFrom: ref(record(child, { Id: 'a01000000000002AAA' })) })).toThrow('in an element that words the fault itself');
  });

  it('stops with a Gap for an Id that names no record', () => {
    expect(() => reads('Text__c', record(child, { Parent__c: 'a01000000000009AAA' }), 'Text__c', () => null)).toThrow('a lookup that names no record (vFrom.Parent__r.Text__c)');
  });

  it('is looked up for a parent given by its Id, and only a text', () => {
    const source = record(child, { Parent__c: 'a01000000000001AAA' });
    expect(reads('Text__c', source)).toBe('found by Id');
    expect(() => reads('Sum__c', source)).toThrow('a relationship of vFrom (vFrom.Parent__r.Sum__c)');
  });

  it('writes nothing to a text for an empty checkbox, and stops with a Gap elsewhere', () => {
    expect(reads('Done__c', childOf(record(target)))).toBeNull();
    expect(() => reads('Done__c', childOf(record(target)), 'Done__c')).toThrow('an empty checkbox of a parent record');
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
