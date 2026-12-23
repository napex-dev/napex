// What a live org carries from one transaction to the next: records and cached values across reloads, failed jobs, Ids (docs/explanation/design/preview.md).

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { openLiveOrg, openProject, readOrgData, type Json, type LiveOrg } from '../src/index.ts';

const roots: string[] = [];
afterAll(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

const xml = (tag: string, body: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://soap.sforce.com/2006/04/metadata">${body}</${tag}>`;
const field = (name: string, type: string, extra = '') => xml('CustomField', `<fullName>${name}</fullName><label>${name}</label><type>${type}</type>${extra}`);
const TEXT = '<length>20</length>';
const NUMBER = '<precision>10</precision><scale>0</scale>';
const PARTITION = xml('PlatformCachePartition', '<isDefaultPartition>true</isDefaultPartition><masterLabel>p</masterLabel><platformCachePartitionTypes><allocatedCapacity>5</allocatedCapacity><cacheType>Organization</cacheType></platformCachePartitionTypes>');

function project(files: { [path: string]: string }) {
  const root = mkdtempSync(join(tmpdir(), 'napex-live-'));
  roots.push(root);
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
  mkdirSync(join(root, 'seed'));
  for (const [path, text] of Object.entries(files)) write(path, text);
  const org: LiveOrg = openLiveOrg(
    () => openProject(root),
    { seed: (p) => readOrgData(p, join(root, 'seed')).records },
  );
  const report = (method: string, args: { [name: string]: Json } = {}) => org.call({ className: 'C', method, args, wire: false });
  const value = (method: string, args: { [name: string]: Json } = {}): any => {
    const { outcome } = report(method, args);
    if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
    return outcome.value;
  };
  return { org, write, report, value };
}

describe('records across a reload', () => {
  const files = (type: string, extra: string) => ({
    'force-app/objects/Account/fields/Qty__c.field-meta.xml': field('Qty__c', type, extra),
    'force-app/objects/Account/fields/Note__c.field-meta.xml': field('Note__c', 'Text', TEXT),
    'force-app/classes/C.cls': `public class C {
      @AuraEnabled public static void make(String name, String note) { Account a = new Account(Name = name, Note__c = note); a.put('Qty__c', ${type === 'Text' ? "'12'" : '12'}); insert a; }
      @AuraEnabled public static Object all() { return [SELECT Name, Qty__c FROM Account ORDER BY Name]; }
    }`,
    'seed/Account.csv': 'Name\nSeeded\n',
  });

  it('converts a value of a changed field type where that is certain, else drops it with a warning', () => {
    const { org, write, report, value } = project(files('Text', TEXT));
    value('make', { name: 'A' });
    write('force-app/classes/C.cls', `public class C {
      @AuraEnabled public static void make() { Account a = new Account(Name = 'B', Qty__c = 'many'); insert a; }
      @AuraEnabled public static Object all() { return [SELECT Name, Qty__c FROM Account ORDER BY Name]; }
      @AuraEnabled public static Object sum() { Account a = [SELECT Qty__c FROM Account WHERE Name = 'A']; return a.Qty__c + 1; }
    }`);
    org.reload();
    value('make');
    write('force-app/objects/Account/fields/Qty__c.field-meta.xml', field('Qty__c', 'Number', NUMBER));
    write('force-app/classes/C.cls', `public class C {
      @AuraEnabled public static Object all() { return [SELECT Name, Qty__c FROM Account ORDER BY Name]; }
      @AuraEnabled public static Object sum() { Account a = [SELECT Qty__c FROM Account WHERE Name = 'A']; return a.Qty__c + 1; }
    }`);
    org.reload();
    const all = report('all');
    expect(all.warnings.join()).toMatch(/Account\.Qty__c/);
    expect((all.outcome as any).value.map((a: any) => [a.Name, a.Qty__c])).toEqual([['A', 12], ['B', undefined], ['Seeded', undefined]]);
    expect(value('sum')).toBe(13);
  });

  it('drops the values of a removed field', () => {
    const { org, write, value, report } = project(files('Text', TEXT));
    value('make', { name: 'A', note: 'n' });
    const noNote = `public class C {
      @AuraEnabled public static Object all() { return [SELECT Name FROM Account ORDER BY Name]; }
    }`;
    rmSync(join(roots.at(-1)!, 'force-app/objects/Account/fields/Note__c.field-meta.xml'));
    write('force-app/classes/C.cls', noNote);
    org.reload();
    expect(report('all').warnings.join()).toMatch(/Note__c/);
    expect(value('all').map((a: any) => a.Name)).toEqual(['A', 'Seeded']);
  });

  it('lays only what transactions changed over the new seed and setup records', () => {
    const { org, write, value } = project({
      'force-app/classes/C.cls': `public class C {
        @AuraEnabled public static void rename() { Account a = [SELECT Id FROM Account WHERE Name = 'One']; a.Name = 'Uno'; update a; delete [SELECT Id FROM Account WHERE Name = 'Two']; }
        @AuraEnabled public static Object names() { List<String> out = new List<String>(); for (Account a : [SELECT Name, Site FROM Account ORDER BY Name]) out.add(a.Name + ':' + a.Site); return out; }
        @AuraEnabled public static Integer psets() { return [SELECT count() FROM PermissionSet WHERE Name = 'Added']; }
        @AuraEnabled public static Integer classes() { return [SELECT count() FROM ApexClass WHERE Name = 'Later']; }
      }`,
      'seed/Account.csv': 'Id,Name,Site\n001000000000001,One,a\n001000000000002,Two,b\n001000000000003,Three,c\n',
    });
    value('rename');
    write('force-app/permissionsets/Added.permissionset-meta.xml', xml('PermissionSet', '<label>Added</label>'));
    write('force-app/classes/Later.cls', 'public class Later {}');
    write('seed/Account.csv', 'Id,Name,Site\n001000000000001,One,edited\n001000000000002,Two,b\n001000000000003,Three,edited\n001000000000004,Four,d\n');
    org.reload();
    expect([value('psets'), value('classes')]).toEqual([1, 1]);
    expect(value('names')).toEqual(['Four:d', 'Three:edited', 'Uno:edited']);
    org.reload();
    expect(value('names')).toEqual(['Four:d', 'Three:edited', 'Uno:edited']);
  });
});

describe('Platform Cache across transactions', () => {
  const controller = (extra = '') => `public class C {
    public enum Colour { RED, GREEN }
    public class Box { public Colour c = Colour.RED; public Integer n = 1; ${extra} }
    @AuraEnabled public static void put() { Cache.Org.put('k', Colour.RED); Cache.Org.put('box', new Box()); Cache.Org.put('map', new Map<Colour, Integer>{ Colour.GREEN => 2 }); }
    @AuraEnabled public static String read() { Colour c = (Colour) Cache.Org.get('k'); Box b = (Box) Cache.Org.get('box'); Map<Colour, Integer> m = (Map<Colour, Integer>) Cache.Org.get('map'); return (c == Colour.RED) + ' ' + new Set<Colour>{ Colour.RED }.contains(c) + ' ' + (b.c == Colour.RED) + ' ' + b.n + ' ' + m.get(Colour.GREEN); }
    @AuraEnabled public static void pattern() { Cache.Org.put('p', Pattern.compile('a')); }
    @AuraEnabled public static Boolean hasPattern() { return Cache.Org.contains('p'); }
  }`;
  const files = () => ({
    'force-app/cachePartitions/p.cachePartition-meta.xml': PARTITION,
    'force-app/classes/C.cls': controller(),
    'force-app/classes/Other.cls': `public class Other { @AuraEnabled public static String text() { return String.valueOf(Cache.Org.get('k')); } }`,
  });

  it('rebinds enum constants and user objects to the receiving transaction, also after a reload changed the class', () => {
    const { org, write, value } = project(files());
    value('put');
    expect(value('read')).toBe('true true true 1 2');
    const other = org.call({ className: 'Other', method: 'text', args: {}, wire: false }).outcome;
    expect(other).toEqual({ kind: 'result', value: 'RED' });
    write('force-app/classes/C.cls', controller('public String added;'));
    org.reload();
    expect(value('read')).toBe('true true true 1 2');
  });

  it('drops what cannot be rebound, with a warning', () => {
    const { org, write, value, report } = project(files());
    value('put');
    write('force-app/classes/C.cls', `public class C { @AuraEnabled public static Object read() { return String.valueOf(Cache.Org.get('k')); } }`);
    org.reload();
    const read = report('read');
    expect(read.outcome).toEqual({ kind: 'result', value: null });
    expect(read.warnings.join()).toMatch(/'k'/);
  });

  it('has the call that put an uncopyable value report it, and nothing after it throw', () => {
    const { org, value, report } = project(files());
    expect(report('pattern').warnings.join()).toMatch(/'p'.*Pattern/);
    expect(value('hasPattern')).toBe(false);
    expect(org.records('Account')).toEqual([]);
    expect(() => org.reload()).not.toThrow();
  });
});

describe('failed jobs', () => {
  const { org, value } = project({
    'force-app/classes/Q.cls': `public class Q implements Queueable { public void execute(QueueableContext c) { Integer x = 1 / 0; } }`,
    'force-app/classes/B.cls': `public class B implements Database.Batchable<SObject> {
      public Database.QueryLocator start(Database.BatchableContext c) { Integer x = 1 / 0; return null; }
      public void execute(Database.BatchableContext c, List<Account> s) {}
      public void finish(Database.BatchableContext c) {}
    }`,
    'force-app/classes/C.cls': `public class C {
      @AuraEnabled public static void queueable() { System.enqueueJob(new Q()); }
      @AuraEnabled public static void batch() { Database.executeBatch(new B()); }
      @AuraEnabled public static void later() { fail(); }
      @future static void fail() { Integer x = 1 / 0; }
      @AuraEnabled public static Object jobs() { return [SELECT JobType, Status, MethodName FROM AsyncApexJob]; }
    }`,
  });

  it.each([
    ['queueable', 'Queueable'],
    ['later', 'Future'],
    ['batch', 'BatchApex'],
  ])('shows the %s job as Failed', (method, type) => {
    org.reset();
    value(method);
    const [ran] = org.runJobs();
    expect(ran!.outcome.kind).toBe('error');
    expect(ran!.warnings.join()).toMatch(/not recorded/);
    expect(value('jobs')).toEqual([expect.objectContaining({ JobType: type, Status: 'Failed' })]);
  });
});

it('says how many queued jobs a reload did not run', () => {
  const { org, value } = project({
    'force-app/classes/Chain.cls': `public class Chain implements Queueable { public void execute(QueueableContext c) { System.enqueueJob(new Chain()); } }`,
    'force-app/classes/C.cls': `public class C { @AuraEnabled public static void chain() { for (Integer i = 0; i < 3; i++) System.enqueueJob(new Chain()); } }`,
  });
  value('chain');
  org.reload();
  const ran = org.runJobs();
  expect(ran).toHaveLength(100);
  expect(ran.flatMap((r) => r.warnings).join()).toMatch(/3 queued jobs did not run/);
  expect(org.pendingJobs).toBe(false);
});

it('runs field initializers and the no-argument constructor for an argument of a custom class', () => {
  const { value, report } = project({
    'force-app/classes/C.cls': `public class C {
      public class Init { @AuraEnabled public Integer n = 5; @AuraEnabled public Integer m; public String secret = 's'; public Init() { m = 7; } }
      public class Plain { @AuraEnabled public String a { get; set; } }
      public class Needs { @AuraEnabled public String a; public Needs(String a) { this.a = a; } }
      @AuraEnabled public static String init(Init i) { return i.n + '/' + i.m + '/' + i.secret; }
      @AuraEnabled public static String plain(Plain p) { return p.a; }
      @AuraEnabled public static String needs(Needs x) { return x.a; }
    }`,
  });
  expect(value('init', { i: {} })).toBe('5/7/s');
  expect(value('init', { i: { m: 1 } })).toBe('5/1/s');
  expect(report('init', { i: {} }).warnings.join()).toMatch(/not recorded/);
  expect(report('plain', { p: { a: 'x' } }).warnings.join()).not.toMatch(/not recorded/);
  expect(report('needs', { x: { a: 'x' } }).outcome).toMatchObject({ kind: 'gap' });
});

it('does not reuse the Ids of a rolled-back call', () => {
  const { org, value, report } = project({
    'force-app/classes/C.cls': `public class C {
      public class Oops extends Exception {}
      @AuraEnabled public static String add(Boolean fail) { Account a = new Account(Name = 'x'); insert a; if (fail) throw new Oops(a.Id); return a.Id; }
    }`,
  });
  const failed = () => (report('add', { fail: true }).outcome as any).error.body.message as string;
  const first = failed();
  const second = failed();
  const kept = value('add', { fail: false });
  expect(new Set([first, second, kept]).size).toBe(3);
  org.reset();
  expect(value('add', { fail: false })).toBe(first);
});
