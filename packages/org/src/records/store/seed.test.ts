import { describe, expect, it } from 'vitest';
import { string, unreadSettings, type SObjectDescribe } from '@napex/apex-model';
import { SeedError, parseCsv, readSeed, readSetupRecords } from '@napex/org/records';
import { orgRuntime } from '@napex/project/org-kit';

const account: SObjectDescribe = {
  name: 'Account',
  keyPrefix: '001',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', createable: true },
    { name: 'NumberOfEmployees', type: 'int', createable: true, nillable: true },
    { name: 'AnnualRevenue', type: 'currency', createable: true, nillable: true },
    { name: 'IsActive__c', type: 'boolean', createable: true, defaultValue: true },
    { name: 'CreatedDate', type: 'datetime' },
    { name: 'Founded__c', type: 'date', createable: true, nillable: true },
    { name: 'Opens__c', type: 'time', createable: true, nillable: true },
    { name: 'Logo__c', type: 'base64', nillable: true },
    { name: 'Spot__c', type: 'location', nillable: true },
    { name: 'BillingStreet', type: 'textarea', createable: true, nillable: true },
    { name: 'BillingAddress', type: 'address', nillable: true },
  ],
};
const describes = (name: string) => (name.toLowerCase() === 'account' ? account : undefined);
const orgSettings = () => ({ ...unreadSettings(), personAccounts: false });
const seed = (text: string) => readSeed([{ sobject: 'Account', file: 'Account.csv', text }], describes);

describe('parseCsv', () => {
  it('reads quoted commas, doubled quotes, line breaks and CRLF', () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi""\nthere"\r\n')).toEqual([['a', 'b'], ['x, y', 'say "hi"\nthere']]);
  });

  it('skips a byte order mark and refuses an unclosed quote', () => {
    expect(parseCsv('\uFEFFName\nA')).toEqual([['Name'], ['A']]);
    expect(() => parseCsv('"open')).toThrow(SeedError);
  });
});

describe('readSeed', () => {
  it('types values by field, fills checkbox defaults, and makes 18-character Ids', () => {
    const { records, warnings } = seed('Id,Name,NumberOfEmployees,AnnualRevenue,Logo__c\n001000000000001,Acme,5,1.50,eA==\n,Globex,,,\n');
    expect(records).toHaveLength(2);
    const [acme, globex] = records;
    expect(acme!.id).toBe('001000000000001AAA');
    const field = (r: typeof acme, n: string) => r!.fields.find((f) => f.name === n)?.value;
    expect(field(acme, 'NumberOfEmployees')).toEqual({ t: 'Integer', v: 5 });
    expect(field(acme, 'AnnualRevenue')?.t).toBe('Decimal');
    expect(field(acme, 'IsActive__c')).toEqual({ t: 'Boolean', v: true });
    expect(field(globex, 'NumberOfEmployees')).toBeNull();
    expect(globex!.id).toMatch(/^0015B1/);
    expect(warnings).toEqual([]);
    expect(field(acme, 'Logo__c')?.t).toBe('Ref');
    expect(field(globex, 'Logo__c')).toBeNull();
    expect(() => seed('Name,Logo__c\nA,not base64!')).toThrow(/row 2, Logo__c: 'not base64!' is not base64/);
  });

  it('reads dates, date/times and times, as Apex and SOQL see them', () => {
    const { records, warnings } = seed('Name,CreatedDate,Founded__c,Opens__c\nAcme,2024-03-31T10:00:00.123+0200,1999-12-31,08:30:00\nGlobex,2024-01-01,,\n');
    expect(warnings).toEqual([]);
    const r = orgRuntime({ objects: [account], org: { orgSettings }, orgData: records }).runAnonymous(`
      Datetime since = Datetime.newInstanceGmt(2024, 1, 1);
      for (Account a : [SELECT Name, CreatedDate, Founded__c, Opens__c FROM Account WHERE CreatedDate >= :since ORDER BY CreatedDate DESC])
        System.debug(a.Name + ' ' + a.CreatedDate.formatGmt('yyyy-MM-dd HH:mm:ss.SSS') + ' ' + a.Founded__c?.year() + ' ' + a.Opens__c?.minute());`);
    expect(r.debug.map((d) => d.message)).toEqual(['Acme 2024-03-31 08:00:00.000 1999 30', 'Globex 2024-01-01 00:00:00.000 null null']);
    expect(() => seed('Name,CreatedDate\nA,31-01-2024')).toThrow(/row 2, CreatedDate: '31-01-2024' is not a date and time/);
    expect(() => seed('Name,Founded__c\nA,2024-02-30')).toThrow(/is not a date/);
  });

  it('keeps a one-column row whose value is empty', () => {
    expect(seed('Name\nA\n\nB\n').records).toHaveLength(3);
  });

  it('refuses unknown fields, duplicate columns, bad values, wrong Ids and duplicates', () => {
    expect(readSeed([{ sobject: 'success', file: 'success.csv', text: 'Name\nx' }], describes).warnings).toEqual(['success.csv: left out: the schema has no SObject success']);
    expect(() => seed('Name,name\nA,B')).toThrow(/in the header twice/);
    expect(() => seed('Name,Foo\nA,1')).toThrow(/has no field Foo/);
    expect(() => seed('Name,NumberOfEmployees\nA,lots')).toThrow(/row 2, NumberOfEmployees: 'lots' is not an Integer/);
    expect(() => seed('Id,Name\n003000000000001,A')).toThrow(/not a Account Id/);
    expect(() => seed('Id,Name\n001000000000001,A\n001000000000001AAA,B')).toThrow(/in the seed twice/);
    expect(() => seed('Name,NumberOfEmployees\nA')).toThrow(/1 values for 2 columns/);
  });
});

describe('values of a type Napex does not hold', () => {
  const run = (records: ReturnType<typeof seed>['records'], body: string) => orgRuntime({ objects: [account], org: { orgSettings }, orgData: records }).runAnonymous(body);
  const message = (r: ReturnType<typeof run>) => r.exception?.message ?? r.notImplemented;

  it('reads a base64 column as a Blob', () => {
    const r = run(seed('Name,Logo__c\nAcme,aGVsbG8=\n').records, `System.debug([SELECT Logo__c FROM Account].Logo__c.toString());`);
    expect(r.debug.map((d) => d.message)).toEqual(['hello']);
  });

  it('warns of an address or location column, and stops with a Gap where a query reads a value of it', () => {
    const { records, warnings } = seed('Name,Spot__c,BillingAddress\nAcme,"1,2",Main Street\nGlobex,,\n');
    expect(warnings).toEqual(['Account.csv: Spot__c, BillingAddress: address and location values are not held; a query that reads one stops with a Gap']);
    for (const field of ['Spot__c', 'BillingAddress']) {
      expect(message(run(records, `Account a = [SELECT ${field} FROM Account WHERE Name = 'Acme']; System.debug(a.${field});`))).toContain(`the seeded value of Account.${field}`);
    }
    expect(run(records, `System.debug([SELECT Name, Spot__c, BillingAddress FROM Account WHERE Name = 'Globex']);`).exception).toBeFalsy();
  });

  it('composes an address from the parts the seed holds', () => {
    const r = run(seed('Name,BillingStreet,BillingAddress\nAcme,Main Street,x\n').records, `System.debug([SELECT BillingAddress FROM Account].BillingAddress.getStreet());`);
    expect(r.debug.map((d) => d.message)).toEqual(['Main Street']);
  });

  it('warns of a setup record value it does not hold', () => {
    const { records, warnings } = readSetupRecords([{ sobject: 'Account', rows: [{ Id: '001000000000001AAA', Spot__c: 'x', Logo__c: '/services/data/v68.0/sobjects/Account/1/Logo__c', CreatedDate: 'soon' }] }], describes);
    expect(records).toHaveLength(1);
    expect(warnings).toEqual(['Account records: Spot__c, Logo__c, CreatedDate hold values that are not read; a query that reads one stops with a Gap']);
  });
});

describe('seeded runs', () => {
  const rt = orgRuntime({ objects: [account], org: { orgSettings }, orgData: seed('Name\nAcme\n').records });

  it('anonymous Apex sees the seed', () => {
    const r = rt.runAnonymous(`System.debug([SELECT COUNT() FROM Account]);`);
    expect(r.debug.map((d) => d.message)).toEqual(['1']);
  });

  it('a test sees it only with SeeAllData=true, and each method gets a fresh copy', () => {
    rt.loadClass(`@IsTest class S {
      @IsTest(SeeAllData=true) static void a() { delete [SELECT Id FROM Account]; }
      @IsTest(SeeAllData=true) static void b() { System.assertEquals(1, [SELECT COUNT() FROM Account]); }
      @IsTest static void c() { System.assertEquals(0, [SELECT COUNT() FROM Account]); }
    }`);
    const run = rt.runTests('S');
    expect(run.methods.map((m) => [m.name, m.outcome, m.seeAllData ?? false])).toEqual([['a', 'Pass', true], ['b', 'Pass', true], ['c', 'Pass', false]]);
  });
});

describe('setup data', () => {
  const setup = readSetupRecords([{ sobject: 'Account', rows: [{ Id: '001000000000001AAA', Name: 'Setup', NumberOfEmployees: 3, CreatedDate: '2024-01-01T00:00:00.000+0000' }] }], describes).records;
  const classes = `@IsTest private class T {
    @IsTest static void sees() { System.assertEquals(1, [SELECT COUNT() FROM Account]); insert new Account(Name = 'New'); System.assertEquals(2, [SELECT COUNT() FROM Account]); }
    @IsTest static void freshCopy() { System.assertEquals(1, [SELECT COUNT() FROM Account]); }
  }`;

  it('types the setup rows, datetimes included (the org row has a created date)', () => {
    expect(setup).toHaveLength(1);
    expect(setup[0]!.fields.map((f) => f.name)).toEqual(['Id', 'Name', 'NumberOfEmployees', 'CreatedDate', 'IsActive__c']);
  });

  it('is seen by a test without SeeAllData, beside inserted rows, and each method starts afresh', () => {
    const runtime = orgRuntime({ objects: [account], org: { orgSettings }, setupData: setup });
    runtime.loadClass(classes, 'T.cls');
    const run = runtime.runTests('T');
    expect(run.methods.map((m) => [m.name, m.outcome, m.message])).toEqual([['freshCopy', 'Pass', null], ['sees', 'Pass', null]]);
  });

  it('builds the seed layer once for every SeeAllData method, beside setup data', () => {
    let reads = 0;
    const acme = { sobject: 'Account', id: '0015B1000000001AAA', get fields() { reads++; return [{ name: 'Name', value: string('Acme') }]; } };
    const runtime = orgRuntime({ objects: [account], org: { orgSettings }, orgData: [acme], setupData: setup });
    runtime.loadClass(`@IsTest class S {
      @IsTest(SeeAllData=true) static void a() { System.assertEquals(2, [SELECT COUNT() FROM Account]); }
      @IsTest(SeeAllData=true) static void b() { System.assertEquals(2, [SELECT COUNT() FROM Account]); }
    }`);
    expect(runtime.runTests('S').methods.map((m) => m.outcome)).toEqual(['Pass', 'Pass']);
    expect(reads).toBe(1);
  });
});
