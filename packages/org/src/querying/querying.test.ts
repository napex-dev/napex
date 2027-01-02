import { parseSoql, parseSosl } from '@napex/apex-parser';
import { sobjectOf, string, type Query, type QueryCondition, type QueryOperand, type SObjectDescribe } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { createOrgRun, runAs } from '../records/index.ts';
import { find, query, queryBatches, type Querier } from './index.ts';
import { fakeOrgHost } from '../../test/org-host.ts';

const describeOf = (name: string, keyPrefix: string, ...fields: string[]) => ({ name, keyPrefix, fields: ['Id', ...fields].map((n: string) => ({ name: n, type: n === 'Id' ? 'id' : 'string' })) }) as unknown as SObjectDescribe;
const objects = [{ ...describeOf('Thing__c', 'a01', 'Name'), searchable: true as const }, describeOf('Event__e', 'e01'), describeOf('EventBusSubscriber', '', 'Name', 'Topic', 'Type'), describeOf('OpenActivity', ''), describeOf('User', '005', 'LocaleSidKey')];

const id = (n: number) => `a0100000000000${n}AAA`;

const processes = describeOf('SlaProcess', '552', 'Name');
const entitled = { ...describeOf('Case', '500'), entitlementProcesses: [{ name: 'Gold' }] };

function orgOf(...names: string[]) {
  return orgWith(objects, ...names);
}

function orgWith(held: SObjectDescribe[], ...names: string[]) {
  const run = createOrgRun(fakeOrgHost({
    objects: held,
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

  it.each([
    ['a case-sensitive field', { caseSensitive: true }, 'grouping values of Code__c, a case-sensitive field, that differ only in case'],
    ['a picklist', { type: 'picklist', picklist: [] }, 'grouping unlisted values of Code__c, a picklist, that differ only in case'],
  ])('stops at spellings no recording groups: %s', (_, field, gap) => {
    const coded = { name: 'Coded__c', keyPrefix: 'a02', fields: [{ name: 'Id', type: 'id' }, { name: 'Code__c', type: 'string', ...field }] } as unknown as SObjectDescribe;
    const org = orgWith([coded]);
    for (const code of ['abc', 'ABC']) org.run.store.records.insert(coded, new Map([['code__c', { name: 'Code__c', value: string(code) }]]));
    const grouping = parseSoql('SELECT COUNT(Id) n FROM Coded__c GROUP BY Code__c', 'test').query as unknown as Query;
    expect(() => query(org.run, org.querier, grouping)).toThrow(gap);
  });

  it.each([
    ['a case-sensitive field', { caseSensitive: true }, 'MIN'],
    ['a case-sensitive field', { caseSensitive: true }, 'MAX'],
    ['a picklist', { type: 'picklist', picklist: [{ value: 'z', label: 'z', active: true }] }, 'MIN'],
  ])('stops at MIN and MAX of spellings no recording orders: %s %s', (_, field, fn) => {
    const coded = { name: 'Coded__c', keyPrefix: 'a02', fields: [{ name: 'Id', type: 'id' }, { name: 'Code__c', type: 'string', ...field }] } as unknown as SObjectDescribe;
    const org = orgWith([coded]);
    for (const code of ['abc', 'ABC']) org.run.store.records.insert(coded, new Map([['code__c', { name: 'Code__c', value: string(code) }]]));
    const aggregating = parseSoql(`SELECT ${fn}(Code__c) n FROM Coded__c`, 'test').query as unknown as Query;
    expect(() => query(org.run, org.querier, aggregating)).toThrow('that differ only in case');
  });

  it('formats for the locale of the user a test runs as', () => {
    const org = orgOf('x');
    const u = org.run.store.records.insert(objects.at(-1)!, new Map([['localesidkey', { name: 'LocaleSidKey', value: string('da_DK') }]]));
    expect(() => runAs(org.run, u, () => org.column('SELECT FORMAT(Name) n FROM Thing__c', 'n'))).toThrow('FORMAT() in the locale da_DK');
  });

  it('matches LIKE with escaped wildcards literally', () => {
    const org = orgOf('50%', '500');
    expect(org.column(`SELECT Name FROM Thing__c WHERE Name LIKE '50\\%'`)).toEqual(['50%']);
    expect(org.column(`SELECT Name FROM Thing__c WHERE Name LIKE '50%'`)).toEqual(['50%', '500']);
  });

  describe('LIKE a list of patterns', () => {
    const like = (value: QueryOperand, path = ['Name'], elementType = 'String'): QueryCondition => ({ kind: 'compare', path, op: 'like', value, elementType });
    const names = (where: QueryCondition) => {
      const org = orgOf('apple', 'banana', 'cherry');
      const all = parseSoql('SELECT Name FROM Thing__c', 'test').query as unknown as Query;
      return query(org.run, org.querier, { ...all, where }).rows.map((row) => (sobjectOf(row)!.fields.get('name')?.value as { v: string }).v);
    };

    it('finds the records that match any of them, and under NOT the others', () => {
      const patterns = [string('a%'), null, string('B%')];
      expect(names(like(patterns))).toEqual(['apple', 'banana']);
      expect(names({ kind: 'not', item: like(patterns) })).toEqual(['cherry']);
    });

    it('finds nothing for an empty list, and under NOT everything', () => {
      expect(names(like([]))).toEqual([]);
      expect(names({ kind: 'not', item: like([]) })).toEqual(['apple', 'banana', 'cherry']);
    });

    it('refuses a list of another type, and stops at a type no recording shows', () => {
      expect(() => names(like([], ['Name'], 'Integer'))).toThrow('Invalid bind expression type of Integer for column of type String');
      expect(() => names(like([], ['Name'], 'Date'))).toThrow('a LIKE pattern that is not text');
    });
  });

  it.each([
    ['no row is there', [], [string('a\\\\\\')]],
    ['another pattern of the list matches', ['apple'], [string('%'), string('a\\\\\\')]],
  ])('stops at a LIKE pattern that ends with an escape, also when %s', (_, held, value) => {
    const org = orgOf(...held);
    const all = parseSoql('SELECT Name FROM Thing__c', 'test').query as unknown as Query;
    expect(() => query(org.run, org.querier, { ...all, where: { kind: 'compare', path: ['Name'], op: 'like', value, elementType: 'String' } })).toThrow('a LIKE pattern that ends with an escape');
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

  it('stops at SlaProcess only when source has an entitlement process, which it would miss', () => {
    expect(orgWith([processes]).column('SELECT Name FROM SlaProcess')).toEqual([]);
    expect(() => orgWith([processes, entitled]).column('SELECT Name FROM SlaProcess')).toThrow("a query of SlaProcess, the project's entitlement processes");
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
    find(run, querier, parseSosl(`FIND 'x' RETURNING Thing__c(Name), Event__e(Id) LIMIT 3`), { inTest: true, dynamic: false, ask: (soql) => (asked.push(soql), null) });
    expect(asked).toEqual([`SELECT Name FROM Thing__c WHERE Id IN ('${id(1)}') LIMIT 2`, `SELECT Id FROM Event__e WHERE Id IN ('${id(1)}') LIMIT 1`]);
  });

  it('is a gap outside a test but for the recorded empty shape', () => {
    const { run, querier } = orgOf();
    const search = (text: string) => find(run, querier, parseSosl(text), { inTest: false, dynamic: false, ask: () => null });
    expect(() => search(`FIND 'xy' IN NAME FIELDS RETURNING Account`)).toThrow('SOSL outside a test');
    expect(search(`FIND 'xy' IN ALL FIELDS RETURNING Account(Name)`)).toEqual([undefined]);
  });
});

describe('a query of EntityDefinition', () => {
  const entity = describeOf('EntityDefinition', '4ie', 'DurableId', 'QualifiedApiName', 'DeveloperName', 'Label', 'IsCustomizable', 'RecordTypesSupported');
  const open = { ...describeOf('Open__c', 'a05'), label: 'Open', labelPlural: 'Open', sharingModel: 'ReadWrite', externalSharingModel: 'ReadWrite' };
  const names = (where: string, ...held: SObjectDescribe[]) => orgWith([entity, open, ...held]).column(`SELECT QualifiedApiName FROM EntityDefinition${where}`, 'qualifiedapiname');

  it('finds an object by a name in any case', () => {
    expect(names(" WHERE QualifiedApiName = 'OPEN__C'")).toEqual(['Open__c']);
  });

  it.each([
    ['no WHERE and no order', '', 'with no ORDER BY'],
    ['a field no recording explains', " WHERE RecordTypesSupported = 'x'", 'for the field recordtypessupported'],
    ['several objects a pattern finds, in no order', " WHERE QualifiedApiName LIKE 'Open%'", 'with no ORDER BY'],
    ['an escape on a field no recording shows', " WHERE Label LIKE 'O\\_pen'", 'with an escape in LIKE'],
    ['an escape under NOT', " WHERE (NOT QualifiedApiName LIKE 'O\\_pen')", 'with an escape in LIKE'],
    ['an ORDER BY of no recording', " WHERE QualifiedApiName LIKE 'Open%' ORDER BY IsCustomizable", 'ordered by iscustomizable'],
  ])('stops at %s', (_, where, gap) => {
    expect(() => names(where)).toThrow(gap);
  });

  it('stops at the Share object of an object file with no sharing model', () => {
    const silent = { ...describeOf('Silent__c', 'a06'), label: 'Silent' };
    expect(() => names(" WHERE QualifiedApiName = 'Silent__Share'", silent)).toThrow('whose object file states no sharingModel');
  });

  it("finds a derived object of the project's own namespace by a DeveloperName without the prefix", () => {
    const own = { ...describeOf('acme__Mine__c', 'a07'), ownNamespace: 'acme' };
    expect(names(" WHERE DeveloperName = 'Mine__ChangeEvent'", own)).toEqual(['acme__Mine__ChangeEvent']);
    expect(names(" WHERE DeveloperName = 'acme__Mine__ChangeEvent'", own)).toEqual([]);
  });

  it('stops at the History object of an untracked object, which the org finds by name until it has listed every object', () => {
    const org = orgWith([entity, open]);
    const history = () => org.column("SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = 'Open__History'", 'qualifiedapiname');
    expect(history).toThrow('which tracks no history');
    org.column("SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName LIKE 'Nothing%'", 'qualifiedapiname');
    expect(history()).toEqual([]);
  });

  it('finds LegalEntityFeed by its name only', () => {
    expect(names(" WHERE QualifiedApiName = 'LegalEntityFeed'")).toEqual(['LegalEntityFeed']);
    expect(names(" WHERE QualifiedApiName LIKE 'LegalEntity%' ORDER BY QualifiedApiName")).toEqual(['LegalEntity', 'LegalEntityShare']);
  });

  it('finds TwoFactorInfo in system mode only', () => {
    const org = orgWith([entity]);
    const found = (apiVersion: number) => query(org.run, { ...org.querier, callerApiVersion: () => apiVersion }, { ...parseSoql('SELECT COUNT() FROM EntityDefinition', 'test').query, where: { kind: 'compare', path: ['QualifiedApiName'], op: '=', value: string('TwoFactorInfo') } } as unknown as Query).count;
    expect([found(50), found(68)]).toEqual([1, 0]);
  });

  it('refuses a for loop over more than one batch before its first row', () => {
    const { run, querier } = orgWith([entity]);
    const looped = (limit: number) => {
      const asked = parseSoql(`SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName LIMIT ${limit}`, 'test').query as unknown as Query;
      const q = { ...asked, limit };
      return queryBatches({ run, querier, query: q, answer: query(run, querier, q) }, false);
    };
    expect(looped(200).first).toHaveLength(200);
    expect(() => looped(201)).toThrow('does not support queryMore()');
  });
});
