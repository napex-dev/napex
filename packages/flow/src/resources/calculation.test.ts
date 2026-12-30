import { Decimal, dateValue, decimal, findField, getField, integer, ref, setField, sobjectOf, temporalOf, type ApexObject, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { assign, fakeFlows, flow, mapValue, record, recordStart, reference, sobjectNamed, startAt } from '../running/fake-flow-host.ts';

const total = sobjectNamed('Total__c', [], {
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Sum__c', type: 'double', scale: 2 },
    { name: 'Count__c', type: 'int' },
    { name: 'Rate__c', type: 'percent', scale: 2 },
    { name: 'Price__c', type: 'currency', scale: 2 },
    { name: 'Day__c', type: 'date' },
    { name: 'Note__c', type: 'string' },
  ],
}) as SObjectDescribe;

const TODAY = 20_000;
const holds = (name: string, dataType: string, more = '') => `<variables><name>${name}</name><dataType>${dataType}</dataType><isCollection>false</isCollection><isInput>true</isInput><isOutput>true</isOutput>${more}</variables>`;
const scaled = (scale: number) => `<scale>${scale}</scale>`;
const item = (target: string, operator: string) => `<assignments><name>Put</name><assignmentItems><assignToReference>${target}</assignToReference><operator>${operator}</operator><value>${reference('vBy')}</value></assignmentItems></assignments>`;
const run = (target: string, operator: string, held: string, inputs: Record<string, Value>) =>
  fakeFlows([flow('Calc', holds('vBy', 'Number', scaled(10)) + held + item(target, operator) + startAt('Put'))], { clock: () => ({ date: dateValue(TODAY), datetime: null }) }, [total]).invoke(inputs);
const number = (text: string): Value => decimal(Decimal.parse(text));
const given = (inputs: Record<string, Value>) => Object.fromEntries(Object.entries(inputs).filter(([, v]) => v !== null));

describe('Add and Subtract on a number (case core/223)', () => {
  it.each<[string, Value, string, Value, number, string]>([
    ['rounds the result half up to the scale', number('10'), 'Add', number('1.255'), 2, '11.26'],
    ['rounds a half away from zero', number('0'), 'Subtract', number('2.5'), 0, '-3.0'],
    ['counts nothing held as 0', null, 'Subtract', number('3'), 2, '-3.0'],
    ['rounds what it holds when nothing is added', number('1.23456789'), 'Add', null, 2, '1.23'],
    ['makes 0 of nothing and nothing', null, 'Add', null, 2, '0.0'],
    ['hands back a large whole number as a Double is written', number('99999999.99'), 'Add', number('0.01'), 2, '1.0E+8'],
  ])('%s', (_, before, operator, more, scale, result) => {
    expect(String(run('vSum', operator, holds('vSum', 'Number', scaled(scale)), given({ vSum: before, vBy: more })).vSum)).toBe(result);
  });

  it('stops with a Gap for a variable with no scale, and for more digits than a Double holds', () => {
    expect(() => run('vSum', 'Add', holds('vSum', 'Number'), { vBy: number('1') })).toThrow('flow Calc.Put: assignment operator Add on vSum, a number with no scale');
    expect(() => run('vSum', 'Add', holds('vSum', 'Number', scaled(2)), { vSum: number('9007199254740993.11'), vBy: number('1') })).toThrow('more digits than a Double holds');
  });
});

describe('Add and Subtract on a date (cases core/223, tests/Tst_FlowNullDate)', () => {
  const day = (before: Value, operator: string, more: Value) => {
    const out = run('vDay', operator, holds('vDay', 'Date'), given({ vDay: before, vBy: more })).vDay as ApexObject | null;
    return out && temporalOf(ref(out))?.key;
  };

  it('cuts the days to whole ones, toward zero', () => {
    expect([day(dateValue(100), 'Add', number('1.9')), day(dateValue(100), 'Add', number('-1.5')), day(dateValue(100), 'Subtract', number('0.9'))]).toEqual([101, 99, 100]);
  });

  it('counts from today when there is no date, and leaves the date when there is no number', () => {
    expect([day(null, 'Subtract', number('3')), day(dateValue(100), 'Add', null), day(null, 'Add', null)]).toEqual([TODAY - 3, 100, null]);
  });
});

const row = holds('vRow', 'SObject', '<objectType>Total__c</objectType>');
const stateOf = (r: unknown) => sobjectOf(r as ApexObject)!;
const fieldOf = (r: unknown, name: string) => getField(stateOf(r), findField(total, name)!);
const textOf = (r: unknown, name: string) => String((fieldOf(r, name) as { v: unknown } | null)?.v ?? null);
const rowWith = (name: string, value: Value) => {
  const made = record(total);
  setField(stateOf(made), findField(total, name)!, value);
  return made;
};

describe('Add and Subtract on a field of a record variable (cases core/223-226)', () => {
  it('rounds to the scale of the field', () => {
    expect(fieldOf(run('vRow.Count__c', 'Add', row, { vRow: ref(rowWith('Count__c', integer(10))), vBy: number('1.5') }).vRow, 'Count__c')).toEqual(integer(12));
  });

  it.each<[string, string, string | null, string]>([
    ['a sum within the scale as it is', '10', '3', '13'],
    ['a large sum within the scale as it is', '99999999.99', '0.01', '100000000.00'],
    ['a sum with the larger scale of the two', '10.0', '3.00', '13.00'],
    ['what it holds with no zeros at the end when nothing is added', '10.00', null, '10.0'],
    ['a rounded sum as a Double is written', '0', '0.0049999999', '0.0'],
  ])('writes to a currency field %s', (_, before, more, result) => {
    const out = run('vRow.Price__c', 'Add', row, given({ vRow: ref(rowWith('Price__c', number(before))), vBy: more === null ? null : number(more) })).vRow;
    expect(textOf(out, 'Price__c')).toBe(result);
  });

  it('stops with a Gap where a Double and a Decimal print a large result differently', () => {
    expect(() => run('vRow.Price__c', 'Add', row, { vRow: ref(rowWith('Price__c', number('10000000'))) })).toThrow('assignment operator Add on vRow.Price__c, with the result 10000000');
  });

  it('writes nothing when nothing is added to a date', () => {
    const empty = record(total);
    const out = run('vRow.Day__c', 'Add', row, { vRow: ref(empty) }).vRow;
    expect([out === empty, stateOf(out).fields.has('day__c')]).toEqual([true, false]);
  });

  it('stops with one Gap for a field of another type, and for a field of $Record', () => {
    for (const operator of ['Add', 'Subtract']) {
      expect(() => run('vRow.Rate__c', operator, row, { vRow: ref(record(total)), vBy: number('3') })).toThrow(`flow Calc.Put: assignment operator ${operator} on vRow.Rate__c`);
      const before = fakeFlows([flow('Counts', item('$Record.Sum__c', operator) + holds('vBy', 'Number', scaled(0)) + recordStart('Put', 'RecordBeforeSave'))], {}, [total]);
      expect(() => before.save([record(total)], { phase: 'before', object: total })).toThrow(`flow Counts.Put: assignment operator ${operator} on $Record.Sum__c`);
    }
  });
});

describe('a record variable that holds no record (case core/224)', () => {
  it('is given one by Add, Subtract and Assign, also of nothing to a number', () => {
    expect(textOf(run('vRow.Sum__c', 'Subtract', row, { vBy: number('3') }).vRow, 'Sum__c')).toBe('-3.0');
    expect(textOf(run('vRow.Sum__c', 'Add', row, {}).vRow, 'Sum__c')).toBe('0.0');
    expect(textOf(run('vRow.Sum__c', 'Assign', row, { vBy: number('3') }).vRow, 'Sum__c')).toBe('3');
    expect(stateOf(run('vRow.Sum__c', 'Assign', row, {}).vRow).fields.has('sum__c')).toBe(true);
  });

  it('stays empty when nothing is added to a date, and gets a record with a day otherwise', () => {
    expect(run('vRow.Day__c', 'Add', row, {}).vRow).toBeNull();
    expect(temporalOf(fieldOf(run('vRow.Day__c', 'Add', row, { vBy: number('1.9') }).vRow, 'Day__c'))?.key).toBe(TODAY + 1);
  });

  it.each<[string, string, string]>([
    ['Note__c', 'String', 'an empty text variable'],
    ['Day__c', 'Date', 'an empty date variable'],
  ])('is given one by an Assign to %s of %s, which holds the field (case core/228)', (name, type) => {
    const body = holds('vGiven', type) + row + assign('Put', `vRow.${name}`, reference('vGiven')) + startAt('Put');
    const out = fakeFlows([flow('Calc', body)], {}, [total]).invoke({}).vRow;
    expect([fieldOf(out, name), stateOf(out).fields.has(name.toLowerCase())]).toEqual([null, true]);
  });

  it('takes a date written in the flow (case core/228)', () => {
    const out = fakeFlows([flow('Calc', row + assign('Put', 'vRow.Day__c', '<dateValue>1970-01-03</dateValue>') + startAt('Put'))], {}, [total]).invoke({}).vRow;
    expect(temporalOf(fieldOf(out, 'Day__c'))?.key).toBe(2);
  });

  it('stops with a Gap for an Assign to a field of a type no recording holds', () => {
    expect(() => run('vRow.Rate__c', 'Assign', row, {})).toThrow('flow Calc.Put: assignment to vRow.Rate__c');
  });
});

describe('a record that Apex passes in (case dml/1184)', () => {
  it.each(['Assign', 'Add', 'Subtract'])('is left alone by %s, which writes to a copy', (operator) => {
    const passed = rowWith('Count__c', integer(10));
    const out = run('vRow.Count__c', operator, row, { vRow: ref(passed), vBy: number('1') }).vRow;
    expect([out === passed, fieldOf(passed, 'Count__c')]).toEqual([false, integer(10)]);
    expect(fieldOf(out, 'Count__c')).toEqual(integer({ Assign: 1, Add: 11, Subtract: 9 }[operator]!));
  });

  it('is handed back as the very record when no field of it is written', () => {
    const passed = record(total);
    expect(run('vBy', 'Add', row, { vRow: ref(passed), vBy: number('1') }).vRow).toBe(passed);
  });

  it('shows what Apex changes before the start and after it', () => {
    const passed = rowWith('Count__c', integer(1));
    const { runner } = fakeFlows([flow('Calc', holds('vBy', 'Number', scaled(0)) + row + item('vBy', 'Add') + startAt('Put'))], {}, [total]);
    const interview = runner.newInterview({} as never, 'Calc', mapValue({ vRow: ref(passed) }))!;
    setField(stateOf(passed), findField(total, 'Count__c')!, integer(2));
    runner.startInterview({} as never, interview);
    const out = interview.outputs!.get('vrow') as { v: ApexObject };
    expect(fieldOf(out.v, 'Count__c')).toEqual(integer(2));
    setField(stateOf(passed), findField(total, 'Count__c')!, integer(3));
    expect(fieldOf(out.v, 'Count__c')).toEqual(integer(3));
  });

  it('stops with a Gap for a fraction assigned to a whole number field', () => {
    expect(() => run('vRow.Count__c', 'Assign', row, { vRow: ref(record(total)), vBy: number('1.5') })).toThrow('a flow that writes the number 1.5 to the whole number field Count__c');
  });
});
