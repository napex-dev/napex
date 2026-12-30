// The filters that look inside a text or in a list, as the query a Get Records hands its host.

import { describe, expect, it } from 'vitest';
import { Decimal, decimal, string, type FieldDescribe, type Value } from '@napex/apex-model';
import { fakeFlows, flow, listValue, literal, record, recordStart, reference, sobjectNamed, startAt, variable, widget } from '../../running/fake-flow-host.ts';

const typed = (name: string, type: string) => ({ name, type }) as unknown as FieldDescribe;
const base = sobjectNamed('Widget__c', ['Tag__c']);
const object = { ...base, fields: [...base.fields, typed('Score__c', 'double'), typed('Parent__c', 'reference')] };

const inputs = variable('vText', 'String', 'input') + variable('vList', 'String', 'input', true) + variable('vNums', 'Number', 'input', true);
const get = (field: string, operator: string, value: string, logic: string) =>
  `<recordLookups><name>Get</name><object>Widget__c</object><storeOutputAutomatically>true</storeOutputAutomatically><filterLogic>${logic}</filterLogic><filters><field>${field}</field><operator>${operator}</operator><value>${value}</value></filters></recordLookups>`;

function whereOf(field: string, operator: string, value: string, given: Record<string, Value> = {}, logic = 'and', stated = {}) {
  const flows = fakeFlows([flow('Finds', inputs + get(field, operator, value, logic) + startAt('Get'))], stated, [object]);
  flows.invoke(given);
  const where = flows.queried[0]![0]!.where!;
  return where.kind === 'and' && where.items.length === 1 ? where.items[0]! : where;
}

const compare = (field: string, op: string, value: unknown) => ({ kind: 'compare', path: [field], op, value });
const texts = (...items: (string | null)[]) => ({ vList: listValue(items.map((t) => (t === null ? null : string(t)))) });
const numbers = (...items: (string | null)[]) => ({ vNums: listValue(items.map((n) => (n === null ? null : decimal(Decimal.parse(n))))) });
const ID = 'a01000000000001';

describe('a filter that looks inside a text', () => {
  it.each([
    ['Contains', '%a%'],
    ['StartsWith', 'a%'],
    ['EndsWith', '%a'],
  ])('%s takes the trimmed text at its place', (operator, pattern) => {
    expect(whereOf('Tag__c', operator, reference('vText'), { vText: string(' a\n') })).toEqual(compare('Tag__c', 'like', string(pattern)));
  });

  it('takes wildcards as plain characters', () => {
    expect(whereOf('Tag__c', 'Contains', literal('a%_\\'))).toEqual(compare('Tag__c', 'like', string('%a\\%\\_\\\\%')));
  });

  it('reads a whole number without decimals', () => {
    expect(whereOf('Tag__c', 'EndsWith', '<numberValue>100.0</numberValue>')).toEqual(compare('Tag__c', 'like', string('%100')));
  });

  it('is met by every field with a value when the text is blank', () => {
    const filled = compare('Tag__c', '!=', null);
    expect([whereOf('Tag__c', 'Contains', reference('vText')), whereOf('Tag__c', 'Contains', literal(' '))]).toEqual([filled, filled]);
    expect(whereOf('Tag__c', 'Contains', reference('vText'), {}, 'NOT 1')).toEqual({ kind: 'not', item: filled });
  });
});

describe('a filter that looks in a list', () => {
  it('finds nothing in a list that is null or empty', () => {
    const none = compare('Tag__c', 'in', []);
    expect([whereOf('Tag__c', 'In', reference('vList')), whereOf('Tag__c', 'In', reference('vList'), texts())]).toEqual([none, none]);
    expect(whereOf('Tag__c', 'NotIn', reference('vList'))).toEqual(compare('Tag__c', 'not in', []));
  });

  it('never meets a null field when a list of texts holds a blank, also under NOT', () => {
    const given = texts(null, 'a', '');
    const met = compare('Tag__c', 'in', [string('a')]);
    const unmet = compare('Tag__c', 'not in', [string('a'), null]);
    expect([whereOf('Tag__c', 'In', reference('vList'), given), whereOf('Tag__c', 'NotIn', reference('vList'), given, 'NOT 1')]).toEqual([met, met]);
    expect([whereOf('Tag__c', 'NotIn', reference('vList'), given), whereOf('Tag__c', 'In', reference('vList'), given, 'NOT 1')]).toEqual([unmet, unmet]);
  });

  it('leaves blanks out of a list of numbers or Ids', () => {
    expect(whereOf('Score__c', 'NotIn', reference('vNums'), numbers(null))).toEqual(compare('Score__c', 'not in', []));
    expect(whereOf('Id', 'NotIn', reference('vList'), texts(null, ID))).toEqual(compare('Id', 'not in', [string(ID)]));
  });

  it('takes a single text as a list of one for NotIn, and never meets In', () => {
    const given = { vText: string('a ') };
    expect(whereOf('Tag__c', 'NotIn', reference('vText'), given)).toEqual(compare('Tag__c', 'not in', [string('a')]));
    expect(whereOf('Tag__c', 'NotIn', reference('vText'))).toEqual(compare('Tag__c', 'not in', [null]));
    expect(whereOf('Tag__c', 'In', reference('vText'), given)).toEqual(compare('Tag__c', 'in', []));
  });
});

describe('a filter the org fails or nobody recorded', () => {
  const fault = 'An unhandled fault has occurred in this flow';

  it('faults on a text that is no Id, and on a search inside an Id', () => {
    expect(() => whereOf('Id', 'In', reference('vList'), texts('abc', ID))).toThrow(fault);
    expect(() => whereOf('Id', 'Contains', reference('vText'))).toThrow(fault);
  });

  it('is a gap for that fault in a test and in a record-triggered flow', () => {
    const message = 'that faults on an Id field, in a test or a record-triggered flow';
    expect(() => whereOf('Id', 'Contains', reference('vText'), {}, 'and', { runningTest: () => true })).toThrow(message);
    const triggered = fakeFlows([flow('Finds', get('Id', 'Contains', literal('a'), 'and') + recordStart('Get'))], {}, [object]);
    expect(() => triggered.save([record(widget)])).toThrow(message);
  });

  it.each<[string, () => unknown, string]>([
    ['a lookup field', () => whereOf('Parent__c', 'In', reference('vList'), texts(ID)), 'In on a field of the type reference'],
    ['a null among numbers', () => whereOf('Score__c', 'In', reference('vNums'), numbers(null, '1')), 'In with a null among several numbers'],
    ['a single value under NOT', () => whereOf('Tag__c', 'In', reference('vText'), {}, 'NOT 1'), 'In with a single value under NOT'],
    ['a single value on a number', () => whereOf('Score__c', 'NotIn', literal('1')), 'NotIn with a single value on a field of the type double'],
    ['a number with decimals in a text', () => whereOf('Tag__c', 'Contains', '<numberValue>1.5</numberValue>'), 'Contains with a number that has decimals'],
    ['other white space at an end', () => whereOf('Tag__c', 'Contains', reference('vText'), { vText: string('a\r') }), 'Contains with a text that starts or ends in white space'],
    ['a field the object lacks', () => whereOf('Gone__c', 'In', reference('vList')), 'In on Gone__c, a field Widget__c does not have'],
  ])('is a gap for %s', (_, run, message) => {
    expect(run).toThrow(`flow Finds.Get: filter operator ${message}`);
  });
});
