import { parseSoql, parseSosl } from '@napex/apex-parser';
import { sobjectOf, string, type Query, type SObjectDescribe } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { createOrgRun, runAs } from '../records/index.ts';
import { find, query, type Querier } from './index.ts';
import { fakeOrgHost } from '../../test/org-host.ts';

const describeOf = (name: string, keyPrefix: string, ...fields: string[]) => ({ name, keyPrefix, fields: ['Id', ...fields].map((n: string) => ({ name: n, type: n === 'Id' ? 'id' : 'string' })) }) as unknown as SObjectDescribe;
const objects = [describeOf('Thing__c', 'a01', 'Name'), describeOf('Event__e', 'e01'), describeOf('EventBusSubscriber', '', 'Name', 'Topic', 'Type'), describeOf('OpenActivity', ''), describeOf('User', '005', 'LocaleSidKey')];

const id = (n: number) => `a0100000000000${n}AAA`;

function orgOf(...names: string[]) {
  const run = createOrgRun(fakeOrgHost({
    objects,
    orgData: () => names.map((name, i) => ({ sobject: 'Thing__c', id: id(i + 1), fields: [{ name: 'Id', value: string(id(i + 1)) }, { name: 'Name', value: string(name) }] })),
    triggerNames: () => ['OnEvent'],
  }));
  const querier: Querier = {
    loc: { file: 'test', line: 1, col: 1 } as Querier['loc'],
    classSharing: () => 'without',
    callerApiVersion: () => 50,
    equals: (a, b) => a === b,
    customLabel: () => undefined,
    orgDomain: () => undefined,
  };
  const column = (text: string, name = 'name') => {
    const parsed = parseSoql(text, 'test').query;
    const condition = (c: NonNullable<typeof parsed.where>): NonNullable<Query['where']> => {
      if (c.kind === 'not') return { kind: 'not', item: condition(c.item) };
      if (c.kind !== 'compare') return { kind: c.kind, items: c.items.map(condition) };
      return { kind: 'compare', path: c.path, op: c.op, value: string(String((c.value as { literal: { value: unknown } }).literal.value)), literal: true };
    };
    const q = { from: parsed.from, select: parsed.select, orderBy: parsed.orderBy, ...(parsed.where && { where: condition(parsed.where) }), ...(parsed.allRows && { allRows: true as const }) } as Query;
    return query(run, querier, q).rows.map((row) => (sobjectOf(row)!.fields.get(name)?.value as { v: string }).v);
  };
  return { run, querier, column };
}

describe('a query', () => {
  it('filters, sorts and shapes the stored rows', () => {
    const org = orgOf('beta', 'Zed', 'alpha');
    expect(org.column('SELECT Name FROM Thing__c ORDER BY Name DESC')).toEqual(['Zed', 'beta', 'alpha']);
  });

  it('formats for the locale of the user a test runs as', () => {
    const org = orgOf('x');
    const u = org.run.store.records.insert(objects.at(-1)!, new Map([['localesidkey', { name: 'LocaleSidKey', value: string('da_DK') }]]));
    expect(() => runAs(org.run, u, () => org.column('SELECT FORMAT(Name) n FROM Thing__c', 'n'))).toThrow('FORMAT() in the locale da_DK');
  });

  it('matches LIKE with escaped wildcards literally', () => {
    const org = orgOf('50%', '500');
    expect(org.column(`SELECT Name FROM Thing__c WHERE Name LIKE '50\\\\%'`)).toEqual(['50%']);
    expect(org.column(`SELECT Name FROM Thing__c WHERE Name LIKE '50%'`)).toEqual(['50%', '500']);
  });

  it('matches a 15-character Id and refuses a literal that is no Id', () => {
    const org = orgOf('x');
    expect(org.column(`SELECT Name FROM Thing__c WHERE Id = '${id(1).slice(0, 15)}'`)).toEqual(['x']);
    expect(() => org.column(`SELECT Name FROM Thing__c WHERE Id = 'abc'`)).toThrow('invalid ID field: abc');
  });

  it('reads a deleted row only with ALL ROWS, whatever the case of the object name', () => {
    const org = orgOf('gone', 'kept');
    org.run.store.records.delete(id(1));
    expect(org.column('SELECT Name FROM THING__C')).toEqual(['kept']);
    expect(org.column('SELECT Name FROM Thing__c ALL ROWS')).toEqual(['gone', 'kept']);
  });

  it('asks a computed view for its rows, and refuses one that only a parent can list', () => {
    const org = orgOf();
    expect(org.column(`SELECT Name FROM EventBusSubscriber WHERE Type = 'ApexTrigger' AND Topic = 'Event__e'`)).toEqual(['OnEvent']);
    expect(() => org.column('SELECT Id FROM OpenActivity')).toThrow('entity type OpenActivity does not support query');
  });
});

describe('a search', () => {
  it('asks for each RETURNING object the fixed Ids, sharing the overall LIMIT', () => {
    const { run, querier } = orgOf();
    run.search.fixedIds = [id(1)];
    const asked: string[] = [];
    find(run, querier, parseSosl(`FIND 'x' RETURNING Thing__c(Name), Event__e(Id) LIMIT 3`), { inTest: true, ask: (soql) => (asked.push(soql), null) });
    expect(asked).toEqual([`SELECT Name FROM Thing__c WHERE Id IN ('${id(1)}') LIMIT 2`, `SELECT Id FROM Event__e WHERE Id IN ('${id(1)}') LIMIT 1`]);
  });

  it('is a gap outside a test but for the recorded empty shape', () => {
    const { run, querier } = orgOf();
    const search = (text: string) => find(run, querier, parseSosl(text), { inTest: false, ask: () => null });
    expect(() => search(`FIND 'xy' IN NAME FIELDS RETURNING Account`)).toThrow('SOSL outside a test');
    expect(search(`FIND 'xy' IN ALL FIELDS RETURNING Account(Name)`)).toEqual([undefined]);
  });
});
