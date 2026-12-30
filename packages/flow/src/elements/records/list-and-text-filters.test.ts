// The filters that look inside a text or in a list, as the query a Get Records hands its host.

import { describe, expect, it } from 'vitest';
import { Decimal, boolean, dateValue, decimal, string, type FieldDescribe, type QueryCondition, type Value } from '@napex/apex-model';
import { assign, fakeFlows, flow, listValue, literal, mapValue, record, recordStart, reference, sobjectNamed, startAt, to, variable, widget } from '../../running/fake-flow-host.ts';

const typed = (name: string, type: string, extra: Partial<FieldDescribe> = {}): FieldDescribe => ({ name, type, ...extra });
const options = ['Red', 'Green', 'Blue', 'Dark Red'].map((value) => ({ value, label: value, active: true as const }));
const base = sobjectNamed('Widget__c', ['Tag__c']);
const object = { ...base, fields: [...base.fields, typed('Score__c', 'double'), typed('Parent__c', 'reference'), typed('Pick__c', 'picklist'), typed('Multi__c', 'multipicklist', { picklist: options }), typed('Short__c', 'textarea', { length: 255 }), typed('Long__c', 'textarea', { length: 32768 }), typed('Day__c', 'date'), typed('Money__c', 'currency'), typed('Flag__c', 'boolean'), typed('Share__c', 'percent')] };

const inputs = variable('vText', 'String', 'input') + variable('vList', 'String', 'input', true) + variable('vNums', 'Number', 'input', true) + variable('vDay', 'Date', 'input') + variable('vDays', 'Date', 'input', true) + variable('vOwnDays', 'Date', 'own', true) + variable('vFlag', 'Boolean', 'input') + variable('vFlags', 'Boolean', 'input', true);
const get = (field: string, operator: string, value: string, logic: string) =>
  `<recordLookups><name>Get</name><object>Widget__c</object><storeOutputAutomatically>true</storeOutputAutomatically><filterLogic>${logic}</filterLogic><filters><field>${field}</field><operator>${operator}</operator><value>${value}</value></filters></recordLookups>`;

function whereOf(field: string, operator: string, value: string, given: Record<string, Value> = {}, logic = 'and') {
  const flows = fakeFlows([flow('Finds', inputs + get(field, operator, value, logic) + startAt('Get'))], {}, [object]);
  flows.invoke(given);
  const where = flows.queried[0]![0]!.where!;
  return where.kind === 'and' && where.items.length === 1 ? where.items[0]! : where;
}

const compare = (field: string, op: string, value: unknown) => ({ kind: 'compare', path: [field], op, value });
const texts = (...items: (string | null)[]) => ({ vList: listValue(items.map((t) => (t === null ? null : string(t)))) });
const numbers = (...items: (string | null)[]) => ({ vNums: listValue(items.map((n) => (n === null ? null : decimal(Decimal.parse(n))))) });
const ID = 'a01000000000001';
const MIXED_ID = 'a0100000000Ab1c';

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

  it.each([
    ['of 15 characters', MIXED_ID],
    ['of 18 characters', `${MIXED_ID}AAC`],
    ['of 18 characters in lower case', `${MIXED_ID}AAC`.toLowerCase()],
  ])('takes an Id %s', (_, id) => {
    expect(whereOf('Id', 'In', reference('vList'), texts(id))).toEqual(compare('Id', 'in', [string(id)]));
  });

  it('takes a single text as a list of one for NotIn, and never meets In', () => {
    const given = { vText: string('a ') };
    expect(whereOf('Tag__c', 'NotIn', reference('vText'), given)).toEqual(compare('Tag__c', 'not in', [string('a')]));
    expect(whereOf('Tag__c', 'NotIn', reference('vText'))).toEqual(compare('Tag__c', 'not in', [null]));
    expect(whereOf('Tag__c', 'In', reference('vText'), given)).toEqual(compare('Tag__c', 'in', []));
  });
});

describe('a filter on a field of another type', () => {
  it('looks inside a picklist, a short text area and their like as in a text', () => {
    expect([whereOf('Pick__c', 'Contains', literal('a')), whereOf('Short__c', 'EndsWith', literal('a'))]).toEqual([compare('Pick__c', 'like', string('%a%')), compare('Short__c', 'like', string('%a'))]);
  });

  it('leaves an empty lookup out when a list holds a blank, and an empty date or currency in', () => {
    expect(whereOf('Parent__c', 'NotIn', reference('vList'), texts(null, ID))).toEqual(compare('Parent__c', 'not in', [string(ID), null]));
    expect(whereOf('Money__c', 'NotIn', reference('vNums'), numbers(null))).toEqual(compare('Money__c', 'not in', []));
    expect(whereOf('Day__c', 'NotIn', reference('vDays'), { vDays: listValue([null]) })).toEqual(compare('Day__c', 'not in', []));
  });

  it('takes the dates a flow collects itself', () => {
    const day = dateValue(20455);
    const collect = assign('Collect', 'vOwnDays', reference('vDay'), 'Get').replace('Assign<', 'Add<');
    const flows = fakeFlows([flow('Finds', inputs + collect + get('Day__c', 'In', reference('vOwnDays'), 'or') + startAt('Collect'))], {}, [object]);
    flows.invoke({ vDay: day });
    expect(flows.queried[0]![0]!.where).toEqual({ kind: 'or', items: [compare('Day__c', 'in', [day])] });
  });

  it.each([
    ['assigned', assign('Collect', 'vOwnDays', reference('vDays'), 'Get')],
    ['added to', assign('Collect', 'vOwnDays', reference('vDays'), 'More') + assign('More', 'vOwnDays', reference('vDay'), 'Get').replace('Assign<', 'Add<')],
    ['looped over', '<loops><name>Each</name><collectionReference>vDays</collectionReference><iterationOrder>Asc</iterationOrder><nextValueConnector><targetReference>Collect</targetReference></nextValueConnector><noMoreValuesConnector><targetReference>Get</targetReference></noMoreValuesConnector></loops>' + assign('Collect', 'vOwnDays', reference('Each'), 'Each').replace('Assign<', 'Add<')],
  ])('is a gap for dates given to the flow in a collection and then %s', (how, steps) => {
    const flows = fakeFlows([flow('Finds', inputs + steps + get('Day__c', 'In', reference('vOwnDays'), 'and') + startAt(how === 'looped over' ? 'Each' : 'Collect'))], {}, [object]);
    expect(() => flows.invoke({ vDay: dateValue(1), vDays: listValue([dateValue(2)]) })).toThrow('In with date values from a collection given to the flow');
  });

  it('puts a multi-select value in the order of the picklist', () => {
    expect(whereOf('Multi__c', 'In', reference('vList'), texts('blue;Red', 'Green'))).toEqual(compare('Multi__c', 'in', [string('Red;Blue'), string('Green')]));
  });

  it('asks nothing of a long text when the list is empty', () => {
    expect([whereOf('Long__c', 'In', reference('vList')), whereOf('Long__c', 'NotIn', reference('vList'), texts())]).toEqual([compare('Id', 'in', []), compare('Id', 'not in', [])]);
  });

  it('takes a single null for nothing in In and for every row in NotIn', () => {
    expect([whereOf('Day__c', 'In', reference('vDay')), whereOf('Flag__c', 'NotIn', reference('vFlag'))]).toEqual([compare('Day__c', 'in', []), compare('Flag__c', 'not in', [])]);
    expect(whereOf('Parent__c', 'NotIn', reference('vText'), {}, 'NOT 1')).toEqual(compare('Parent__c', 'in', []));
  });
});

describe('a search inside a multi-select', () => {
  const rows = ['Red', 'Dark Red', 'Red;Green', 'Blue;Dark Red', 'a_b;100%', null];

  function meets(row: string | null, c: QueryCondition): boolean {
    if (c.kind === 'not') return !meets(row, c.item);
    if (c.kind !== 'compare') return c.kind === 'and' ? c.items.every((x) => meets(row, x)) : c.items.some((x) => meets(row, x));
    if (c.op === '!=') return row !== null;
    if (c.op === 'in') return false;
    const sought = (c.value as { v: string }).v.toLowerCase();
    const text = sought.replace(/^%|%$/g, '').replace(/\\(.)/g, '$1');
    const at = row?.toLowerCase().indexOf(text) ?? -1;
    if (sought.startsWith('%') && sought.endsWith('%')) return at >= 0;
    if (sought.startsWith('%')) return row?.toLowerCase().endsWith(text) ?? false;
    return sought.endsWith('%') ? at === 0 : row?.toLowerCase() === text;
  }

  function found(text: string, logic: string, among = rows): (string | null)[] {
    const kept: (string | null)[][] = [];
    const queryMany: Parameters<typeof fakeFlows>[1] = {
      queryMany: (queries) => queries.map((q) => {
        const met = among.filter((row) => meets(row, q.where!));
        kept.push(met);
        return met.map(() => record(object));
      }),
    };
    fakeFlows([flow('Finds', inputs + get('Multi__c', 'Contains', reference('vText'), logic) + startAt('Get'))], queryMany, [object]).invoke({ vText: string(text) });
    return kept[0]!;
  }

  it.each<[string, (string | null)[], (string | null)[]]>([
    ['red', ['Red', 'Red;Green'], ['a_b;100%']],
    ['Red;Green', ['Red;Green'], ['Red', 'Dark Red', 'Blue;Dark Red', 'a_b;100%']],
    ['Green;Red', [], ['Red', 'Dark Red', 'Blue;Dark Red', 'a_b;100%']],
    [' Red; ', ['Red;Green'], ['Dark Red', 'Blue;Dark Red', 'a_b;100%']],
    [';', [], ['Red', 'Dark Red']],
    [' ', [], []],
  ])('for "%s" compares whole values and the text, and its NOT is no complement', (text, met, unmet) => {
    expect([found(text, 'and'), found(text, 'NOT 1')]).toEqual([met, unmet]);
  });

  it('answers for a value the picklist lacks where its past makes no difference', () => {
    expect([found('Dark', 'and'), found('a_b', 'and')]).toEqual([[], ['a_b;100%']]);
    expect(found('Dark', 'NOT 1', ['Red', 'Dark Red'])).toEqual(['Red']);
  });

  it.each([
    ['a blank field', 'zzz', 'NOT 1', null],
    ['a field with the other values, under NOT', 'Red;zzz', 'NOT 1', 'Red'],
    ['a field with the text across its values', 'Red;G', 'and', 'Red;Green'],
  ])('is a gap for %s and a value the picklist lacks', (_, text, logic, row) => {
    expect(() => found(text, logic, [row])).toThrow('Contains for a value the picklist does not define');
  });
});

describe('a filter the org fails', () => {
  const GENERIC = 'An unhandled fault has occurred in this flow';
  const starting = (field: string, operator: string, value: string, given: Record<string, Value>, inTest = false) => {
    const flows = fakeFlows([flow('Finds', inputs + get(field, operator, value, 'and').replace('<storeOutput', '<getFirstRecordOnly>true</getFirstRecordOnly><storeOutput') + startAt('Get'))], { runningTest: () => inTest }, [object]);
    const interview = flows.runner.newInterview({} as never, 'Finds', mapValue(given))!;
    return () => flows.runner.startInterview({} as never, interview);
  };

  it.each<[string, string, string, Record<string, Value>]>([
    ['a text that is no Id beside one', 'Id', 'In', texts('abc', ID)],
    ['a lookup and a text that is no Id', 'Parent__c', 'NotIn', texts('abc')],
    ['a long text and a list', 'Long__c', 'In', texts(null)],
  ])('faults on %s', (_, field, operator, given) => {
    expect(starting(field, operator, reference('vList'), given)).toThrow(GENERIC);
  });

  it.each<[string, string, string, string, Record<string, Value>]>([
    ['a search inside an Id', 'Id', 'Contains', 'vText', {}],
    ['a search at the start of a multi-select', 'Multi__c', 'StartsWith', 'vText', {}],
    ['a single date', 'Day__c', 'In', 'vDay', { vDay: dateValue(1) }],
    ['a single checkbox', 'Flag__c', 'NotIn', 'vFlag', { vFlag: boolean(true) }],
  ])('faults on %s', (_, field, operator, name, given) => {
    expect(starting(field, operator, reference(name), given)).toThrow(GENERIC);
  });

  it('shows the query and the place in a test', () => {
    const shown = "look up records: \nSELECT Id FROM Widget__c WHERE ((Id IN ('abc')))  LIMIT 1\n                                 ^\nERROR at Row:1:Column:34\ninvalid ID field: abc.";
    expect(starting('Id', 'In', reference('vList'), texts('abc'), true)).toThrow(shown);
  });

  it('is a gap in a test when nobody recorded the text', () => {
    expect(starting('Long__c', 'In', reference('vList'), texts('a'), true)).toThrow('flow Finds.Get: the fault of a record filter (a list on a long text) as a text');
    expect(starting('Id', 'In', reference('vList'), texts('abc', ID), true)).toThrow('In that faults, with several values');
  });

  const triggered = (extra: string) => fakeFlows([flow('Finds', get('Id', 'Contains', literal('a'), 'and').replace('</recordLookups>', `<getFirstRecordOnly>true</getFirstRecordOnly>${extra}</recordLookups>`) + `<assignments><name>Note</name><assignmentItems><assignToReference>$Record.Tag__c</assignToReference><operator>Assign</operator><value>${reference('$Flow.FaultMessage')}</value></assignmentItems></assignments>` + recordStart('Get'))], {}, [object]);

  it('fails the save of a record-triggered flow with a general text', () => {
    const [failure] = triggered('').save([record(widget)]);
    expect(failure!.errors[0]).toMatchObject({ code: 'CANNOT_EXECUTE_FLOW_TRIGGER', message: expect.stringContaining(`<b>${GENERIC}</b>`) });
  });

  it('takes the fault path of a record-triggered flow', () => {
    expect(triggered(to('Note', 'faultConnector')).save([record(widget)])).toEqual([]);
  });

  it('is a gap for one of several records', () => {
    expect(() => triggered('').save([record(widget), record(widget)])).toThrow('a record filter that faults for one of several records');
  });
});

describe('a filter nobody recorded or that crashes the org', () => {
  it.each<[string, () => unknown, string]>([
    ['a text as long as an Id', () => whereOf('Id', 'In', reference('vList'), texts('abcdefghijklmno')), 'In with abcdefghijklmno, which has the length of an Id'],
    ['an Id with the key prefix of no object', () => whereOf('Parent__c', 'NotIn', reference('vList'), texts('zzz000000000001')), 'NotIn with zzz000000000001, which has the length of an Id'],
    ['an Id with a wrong end', () => whereOf('Id', 'In', reference('vList'), texts(`${ID}AAB`)), 'In with a01000000000001AAB, an Id whose last three characters do not fit'],
    ['an Id with its end alone in lower case', () => whereOf('Id', 'In', reference('vList'), texts(`${ID}aaa`)), 'In with a01000000000001aaa, an Id whose last three characters do not fit'],
    ['a single text as long as an Id', () => whereOf('Parent__c', 'In', reference('vText'), { vText: string('abcdefghijklmno') }), 'In with abcdefghijklmno, which has the length of an Id'],
    ['a null among numbers', () => whereOf('Score__c', 'In', reference('vNums'), numbers(null, '1')), 'In with a null among several values'],
    ['a single value under NOT', () => whereOf('Tag__c', 'In', reference('vText'), {}, 'NOT 1'), 'In with a single value under NOT'],
    ['a single value on a number', () => whereOf('Score__c', 'NotIn', '<numberValue>1</numberValue>'), 'NotIn with a single'],
    ['a single Id on a lookup', () => whereOf('Parent__c', 'In', reference('vText'), { vText: string(ID) }), 'In with a single Id on a lookup'],
    ['a single null on a lookup', () => whereOf('Parent__c', 'NotIn', reference('vText')), 'NotIn with a single value that is blank on a lookup'],
    ['dates given to the flow', () => whereOf('Day__c', 'In', reference('vDays'), { vDays: listValue([dateValue(1)]) }), 'In with date values from a collection given to the flow'],
    ['a number sought in a multi-select', () => whereOf('Multi__c', 'Contains', '<numberValue>1</numberValue>'), 'Contains with a Decimal on a field of the type multipicklist'],
    ['a multi-select outside a list', () => whereOf('Multi__c', 'NotIn', reference('vList'), texts('Red')), 'NotIn with a value outside the list'],
    ['a multi-select in a list with a blank', () => whereOf('Multi__c', 'In', reference('vList'), texts(null)), 'In with a blank'],
    ['a percent', () => whereOf('Share__c', 'In', reference('vNums'), numbers('1')), 'In on a field of the type percent'],
    ['a number with decimals in a text', () => whereOf('Tag__c', 'Contains', '<numberValue>1.5</numberValue>'), 'Contains with a number that has decimals'],
    ['other white space at an end', () => whereOf('Tag__c', 'Contains', reference('vText'), { vText: string('a\r') }), 'Contains with a text that starts or ends in white space'],
    ['a field the object lacks', () => whereOf('Gone__c', 'In', reference('vList')), 'In on Gone__c, a field Widget__c does not have'],
  ])('is a gap for %s', (_, run, message) => {
    expect(run).toThrow(`flow Finds.Get: filter operator ${message}`);
  });
});
