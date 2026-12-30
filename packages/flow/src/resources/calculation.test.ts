import { Decimal, dateValue, decimal, findField, getField, integer, ref, setField, sobjectOf, temporalOf, type ApexObject, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { fakeFlows, flow, record, recordStart, reference, sobjectNamed, startAt } from '../running/fake-flow-host.ts';

const total = sobjectNamed('Total__c', [], {
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Sum__c', type: 'double', scale: 2 },
    { name: 'Count__c', type: 'int' },
    { name: 'Rate__c', type: 'percent', scale: 2 },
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
    const made = fakeFlows([flow('Calc', holds('vBy', 'Number', scaled(10)) + holds('vDay', 'Date') + item('vDay', operator) + startAt('Put'))], { clock: () => ({ date: dateValue(TODAY), datetime: null }) });
    const { outputs } = made.runner.invokeFlow({} as never, 'Calc', ref({ type: { name: 'Map', args: [] }, fields: new Map(), native: Object.entries(given({ vDay: before, vBy: more })).map(([k, v]) => [{ t: 'String', v: k }, v]) })) as { outputs: Map<string, Value> };
    return temporalOf(outputs.get('vDay')!)?.key;
  };

  it('cuts the days to whole ones, toward zero', () => {
    expect([day(dateValue(100), 'Add', number('1.9')), day(dateValue(100), 'Add', number('-1.5')), day(dateValue(100), 'Subtract', number('0.9'))]).toEqual([101, 99, 100]);
  });

  it('counts from today when there is no date, and leaves the date when there is no number', () => {
    expect([day(null, 'Subtract', number('3')), day(dateValue(100), 'Add', null), day(null, 'Add', null)]).toEqual([TODAY - 3, 100, undefined]);
  });
});

describe('Add and Subtract on a field of a record variable (case core/223)', () => {
  const held = holds('vRow', 'SObject', '<objectType>Total__c</objectType>');
  const fieldOf = (row: ApexObject, name: string) => getField(sobjectOf(row)!, findField(total, name)!) as { v: unknown } | null;

  it('rounds to the scale of the field, and leaves the record it was given', () => {
    const row = record(total);
    setField(sobjectOf(row)!, findField(total, 'Count__c')!, integer(10));
    const out = run('vRow.Count__c', 'Add', held, { vRow: ref(row), vBy: number('1.5') }).vRow as ApexObject;
    expect([fieldOf(out, 'Count__c'), fieldOf(row, 'Count__c')]).toEqual([integer(12), integer(10)]);
  });

  it('makes the record when the variable has none', () => {
    const out = run('vRow.Sum__c', 'Add', held, { vBy: number('3') }).vRow as ApexObject;
    expect(String(fieldOf(out, 'Sum__c')!.v)).toBe('3.0');
  });

  it('stops with a Gap for a field of another type, and for a field of $Record', () => {
    expect(() => run('vRow.Rate__c', 'Subtract', held, { vBy: number('3') })).toThrow('flow Calc.Put: assignment operator Subtract on vRow.Rate__c');
    const before = fakeFlows([flow('Counts', item('$Record.Sum__c', 'Subtract') + holds('vBy', 'Number', scaled(0)) + recordStart('Put', 'RecordBeforeSave'))], {}, [total]);
    expect(() => before.save([record(total)], { phase: 'before', object: total })).toThrow('flow Counts.Put: assignment operator Subtract on $Record.Sum__c');
  });
});
