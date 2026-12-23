import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gaps, openProject, reachable } from '@napex/project';

function project(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-reach-'));
  mkdirSync(join(dir, 'src'));
  for (const [name, source] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, 'src', name)), { recursive: true });
    writeFileSync(join(dir, 'src', name), source);
  }
  writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'src' }], sourceApiVersion: '68.0' }));
  return openProject(dir);
}

describe('reaching triggers', () => {
  it('reaches a trigger when reached code names its object, and the classes the trigger uses', () => {
    const p = project({
      'WidgetTest.cls': '@IsTest class WidgetTest { @IsTest static void t() { insert new Widget__c(); } }',
      'WidgetTrigger.trigger': 'trigger WidgetTrigger on Widget__c (before insert) { WidgetHandler.run(); }',
      'WidgetHandler.cls': 'public class WidgetHandler { public static void run() {} }',
      'GadgetTrigger.trigger': 'trigger GadgetTrigger on Gadget__c (before insert) { GadgetHandler.run(); }',
      'GadgetHandler.cls': 'public class GadgetHandler { public static void run() {} }',
    });
    expect(p.triggers.map((t) => t.name).sort()).toEqual(['GadgetTrigger', 'WidgetTrigger']);
    expect(reachable(p, 'WidgetTest').map((u) => `${u.kind} ${u.name}`).sort()).toEqual(['class WidgetHandler', 'class WidgetTest', 'trigger WidgetTrigger']);
  });

  it('reaches a trigger whose object only a string names, as dynamic DML does', () => {
    const p = project({
      'WidgetTest.cls': "@IsTest class WidgetTest { @IsTest static void t() { insert Schema.getGlobalDescribe().get('Widget__c').newSObject(); } }",
      'WidgetTrigger.trigger': 'trigger WidgetTrigger on Widget__c (before insert) { }',
    });
    expect(reachable(p, 'WidgetTest').some((u) => u.name === 'WidgetTrigger')).toBe(true);
  });

  it('reaches a trigger the parser rejects by the object in its first line, so its parse error shows', () => {
    const p = project({
      'WidgetTest.cls': '@IsTest class WidgetTest { @IsTest static void t() { insert new Widget__c(); } }',
      'WidgetTrigger.trigger': 'trigger WidgetTrigger on Widget__c (before insert) { Integer x = ; }',
    });
    const units = reachable(p, 'WidgetTest');
    expect(units.find((u) => u.kind === 'trigger')?.parseError).toMatch(/WidgetTrigger\.trigger/);
    expect(gaps(units)).toEqual([]);
  });
});

describe('reaching a class named by a custom metadata record in source', () => {
  const files = {
    'JobTest.cls': '@IsTest class JobTest { @IsTest static void t() { Runner.run(); } }',
    'Runner.cls': "public class Runner { public static void run() { Type t = Type.forName('X'); } }",
    'Logger.cls': 'public class Logger { }',
    'Other.cls': 'public class Other { }',
  };
  const withRecords = (extra: Record<string, string>) => {
    const record = `<CustomMetadata xmlns="http://soap.sforce.com/2006/04/metadata" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema"><label>All</label><protected>false</protected><values><field>LoggerClass__c</field><value xsi:type="xsd:string">Logger</value></values><values><field>Count__c</field><value xsi:type="xsd:double">3.0</value></values></CustomMetadata>`;
    return project({ ...files, ...extra, 'customMetadata/Job.All.md-meta.xml': record });
  };

  it('reaches the class a record names when reached code calls Type.forName', () => {
    expect(reachable(withRecords({}), 'JobTest').map((u) => u.name).sort()).toEqual(['JobTest', 'Logger', 'Runner']);
  });

  it('reaches a class a record names with a namespace in front, which code may strip before it loads it', () => {
    const record = `<CustomMetadata xmlns="http://soap.sforce.com/2006/04/metadata" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema"><label>All</label><protected>false</protected><values><field>LoggerClass__c</field><value xsi:type="xsd:string">pkg.Logger</value></values></CustomMetadata>`;
    const p = project({ ...files, 'customMetadata/Job.All.md-meta.xml': record });
    expect(reachable(p, 'JobTest').map((u) => u.name).sort()).toEqual(['JobTest', 'Logger', 'Runner']);
  });

  it('reaches nothing extra when no reached code calls Type.forName', () => {
    const p = withRecords({ 'Runner.cls': 'public class Runner { public static void run() { } }' });
    expect(reachable(p, 'JobTest').map((u) => u.name).sort()).toEqual(['JobTest', 'Runner']);
  });
});

describe('reaching a class a flow calls as an Apex action', () => {
  const flow = (object: string) =>
    `<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><apiVersion>68.0</apiVersion><actionCalls><name>Link</name><actionName>LinkInvocable</actionName><actionType>apex</actionType></actionCalls><processType>AutoLaunchedFlow</processType><start>${object}<triggerType>RecordAfterSave</triggerType></start><status>Active</status></Flow>`;
  const files = {
    'JobTest.cls': '@IsTest class JobTest { @IsTest static void t() { insert new Account(); } }',
    'LinkInvocable.cls': 'public class LinkInvocable { @InvocableMethod public static void link(List<String> ids) { } }',
  };

  it('reaches the class when the flow runs on an object the reached code names', () => {
    const p = project({ ...files, 'flows/F.flow-meta.xml': flow('<object>Account</object><recordTriggerType>Create</recordTriggerType>') });
    expect(reachable(p, 'JobTest').map((u) => u.name).sort()).toEqual(['JobTest', 'LinkInvocable']);
  });

  it('leaves the class out when the flow runs on an object nothing reached names', () => {
    const p = project({ ...files, 'flows/F.flow-meta.xml': flow('<object>Contact</object><recordTriggerType>Create</recordTriggerType>') });
    expect(reachable(p, 'JobTest').map((u) => u.name)).toEqual(['JobTest']);
  });
});
