// What real components needed of a live org: the request's quiddity, custom setting labels, hostnames, overloads, stable setup Ids (docs/explanation/design/preview.md).

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { openProject } from '../index.ts';
import { openLiveOrg, type Json, type LiveOrg } from './index.ts';

const roots: string[] = [];
afterAll(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

const xml = (tag: string, body: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://soap.sforce.com/2006/04/metadata">${body}</${tag}>`;

function project(files: { [path: string]: string }) {
  const root = mkdtempSync(join(tmpdir(), 'napex-live-'));
  roots.push(root);
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
  for (const [path, text] of Object.entries(files)) write(path, text);
  const org: LiveOrg = openLiveOrg(
    () => openProject(root),
    { seed: () => [] },
  );
  const report = (method: string, args: { [name: string]: Json } = {}) => org.call({ className: 'C', method, args, wire: false });
  const value = (method: string, args: { [name: string]: Json } = {}): any => {
    const { outcome } = report(method, args);
    if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
    return outcome.value;
  };
  return { org, write, report, value };
}

describe('Request.getQuiddity()', () => {
  const { org, value, report } = project({
    'force-app/classes/Q.cls': `public class Q implements Queueable { public void execute(QueueableContext c) { insert new Account(Name = Request.getCurrent().getQuiddity().name()); } }`,
    'force-app/classes/B.cls': `public class B implements Database.Batchable<Integer> {
      public List<Integer> start(Database.BatchableContext c) { return new List<Integer>{ 1 }; }
      public void execute(Database.BatchableContext c, List<Integer> s) { Request.getCurrent().getQuiddity(); }
      public void finish(Database.BatchableContext c) {}
    }`,
    'force-app/classes/C.cls': `public class C {
      @AuraEnabled public static String now() { return Request.getCurrent().getQuiddity().name(); }
      @AuraEnabled public static void jobs() { System.enqueueJob(new Q()); later(); }
      @future static void later() { insert new Account(Name = Request.getCurrent().getQuiddity().name()); }
      @AuraEnabled public static void batch() { Database.executeBatch(new B()); }
      @AuraEnabled public static Object names() { List<String> out = new List<String>(); for (Account a : [SELECT Name FROM Account ORDER BY Name]) out.add(a.Name); return out; }
    }`,
  });

  it('stops with a Gap in a call from a component, and names the job kind in a Queueable and a future', () => {
    expect(report('now').outcome).toMatchObject({ kind: 'gap', message: expect.stringContaining("Request.getQuiddity() in a component's call") });
    value('jobs');
    org.runJobs();
    expect(value('names')).toEqual(['FUTURE', 'QUEUEABLE']);
  });

  it('stays a Gap in a batch, where the documentation names several', () => {
    value('batch');
    expect(org.runJobs().map((j) => j.outcome.kind)).toContain('gap');
  });
});

it('reads what toISOString() gives as a Datetime: a parameter, a member of a class and a field of a record', () => {
  const at = '2026-10-23T11:29:10.544Z';
  const { value } = project({
    'force-app/classes/C.cls': `public class C {
      public class W { @AuraEnabled public Datetime at { get; set; } }
      @AuraEnabled public static Object all(Datetime at, List<W> ws, Contact c) { return new List<Datetime>{ at, ws[0].at, c.CreatedDate }; }
    }`,
  });
  expect(value('all', { at, ws: [{ at }], c: { CreatedDate: at } })).toEqual([at, at, at]);
});

it('labels a custom setting in the plural as in the singular, as it has no plural label', () => {
  const { value } = project({
    'force-app/objects/Prefs__c/Prefs__c.object-meta.xml': xml('CustomObject', '<customSettingsType>Hierarchy</customSettingsType><label>My Prefs</label><visibility>Public</visibility>'),
    'force-app/classes/C.cls': `public class C { @AuraEnabled public static String plural() { return Prefs__c.SObjectType.getDescribe().getLabelPlural(); } }`,
  });
  expect(value('plural')).toBe('My Prefs');
});

it('gives the My Domain, Lightning and Visualforce hostnames of the org', () => {
  const { value } = project({
    'force-app/classes/C.cls': `public class C { @AuraEnabled public static Object hosts() { return new List<String>{ DomainCreator.getOrgMyDomainHostname(), DomainCreator.getLightningHostname(), DomainCreator.getVisualforceHostname('c') }; } }`,
  });
  expect(value('hosts')).toEqual(['napex.my.salesforce.com', 'napex.lightning.force.com', 'napex--c.vf.force.com']);
});

it('chooses an overload by the argument names passed, when exactly one has them', () => {
  const { value, report } = project({
    'force-app/classes/C.cls': `public class C {
      @AuraEnabled public static String f(String a) { return 'one ' + a; }
      @AuraEnabled public static String f(String a, Boolean b) { return 'two ' + a + b; }
      @AuraEnabled public static String g(String a) { return a; }
      @AuraEnabled public static String g(Integer a) { return 'i'; }
    }`,
  });
  expect(value('f', { a: 'x' })).toBe('one x');
  expect(value('f', { a: 'x', b: true })).toBe('two xtrue');
  expect(report('f', { a: 'x' }).warnings.join()).toMatch(/overload.*not recorded/);
  expect(report('f', {}).outcome.kind).toBe('problem');
  expect(report('g', { a: 'x' }).outcome.kind).toBe('problem');
});

it('keeps the Id of a setup record when a reload adds one that sorts before it', () => {
  const set = xml('PermissionSet', '<label>Zed</label>');
  const { org, write, value } = project({
    'force-app/permissionsets/Zed.permissionset-meta.xml': set,
    'force-app/classes/C.cls': `public class C {
      @AuraEnabled public static void assign() { insert new PermissionSetAssignment(AssigneeId = UserInfo.getUserId(), PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Zed'].Id); }
      @AuraEnabled public static Object assigned() { List<String> out = new List<String>(); for (PermissionSetAssignment a : [SELECT PermissionSet.Name FROM PermissionSetAssignment WHERE PermissionSet.Name IN ('Aaa', 'Zed')]) out.add(a.PermissionSet.Name); return out; }
      @AuraEnabled public static String id(String name) { return [SELECT Id FROM PermissionSet WHERE Name = :name].Id; }
    }`,
  });
  const before = value('id', { name: 'Zed' });
  value('assign');
  write('force-app/permissionsets/Aaa.permissionset-meta.xml', xml('PermissionSet', '<label>Aaa</label>'));
  org.reload();
  expect(value('assigned')).toEqual(['Zed']);
  expect(value('id', { name: 'Zed' })).toBe(before);
  expect(value('id', { name: 'Aaa' })).not.toBe(before);
});
