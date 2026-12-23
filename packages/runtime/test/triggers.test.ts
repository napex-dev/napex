import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// Synthetic describes; the conformance cases (triggers/*) check behaviour against the org.
const widget: SObjectDescribe = {
  name: 'Widget__c',
  keyPrefix: 'a01',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', createable: true, updateable: true, nillable: true },
  ],
};
const gadget: SObjectDescribe = { ...widget, name: 'Gadget__c', keyPrefix: 'a02' };

function runtime(triggers: string[], classes: string[] = []) {
  const rt = orgRuntime({ objects: [widget, gadget] });
  for (const c of classes) rt.loadClass(c);
  triggers.forEach((t, i) => rt.loadTrigger(t, `T${i}.trigger`));
  return rt;
}
const messages = (r: { debug: { message: string }[] }) => r.debug.map((d) => d.message);

describe('triggers', () => {
  it('run in load order, only for their object and event', () => {
    const rt = runtime([
      `trigger First on Widget__c (before insert) { System.debug('first ' + Trigger.size); }`,
      `trigger Second on Widget__c (before insert, after delete) { System.debug('second ' + Trigger.operationType); }`,
      `trigger Other on Gadget__c (before insert) { System.debug('gadget'); }`,
    ]);
    const r = rt.runAnonymous(`Widget__c w = new Widget__c(Name = 'a');\ninsert w;\nupdate w;\ndelete w;`);
    expect(r.exception).toBeNull();
    expect(messages(r)).toEqual(['first 1', 'second BEFORE_INSERT', 'second AFTER_DELETE']);
  });

  it('replace a trigger loaded before under the same name', () => {
    const rt = runtime([`trigger T on Widget__c (before insert) { System.debug('old'); }`, `trigger T on Widget__c (before insert) { System.debug('new'); }`]);
    expect(messages(rt.runAnonymous(`insert new Widget__c();`))).toEqual(['new']);
  });

  it('call methods declared in their own body', () => {
    const rt = runtime([
      `trigger T on Widget__c (before insert) {
  String label(Integer n) { return 'rows: ' + n; }
  System.debug(label(Trigger.new.size()));
}`,
    ]);
    expect(messages(rt.runAnonymous(`insert new List<Widget__c>{ new Widget__c(), new Widget__c() };`))).toEqual(['rows: 2']);
  });

  it('fire in test methods, and see Trigger context from classes they call', () => {
    const rt = runtime(
      [`trigger T on Widget__c (before insert) { Handler.run(); }`],
      [
        `public class Handler { public static void run() { for (Widget__c w : (List<Widget__c>) Trigger.new) w.Name = 'named ' + Trigger.isBefore; } }`,
        `@IsTest private class WTest { @IsTest static void names() { Widget__c w = new Widget__c(); insert w; System.assertEquals('named true', [SELECT Name FROM Widget__c].Name); } }`,
      ],
    );
    const run = rt.runTests('WTest');
    expect(run.methods.map((m) => [m.outcome, m.message])).toEqual([['Pass', null]]);
  });

  it('report a compile problem in a trigger body', () => {
    const rt = runtime([`trigger T on Widget__c (before insert) { Integer i = 'text'; }`]);
    const r = rt.runAnonymous(`System.debug(1);`);
    expect(r.compiled).toBe(false);
    expect(r.compileProblem).toMatch(/T0\.trigger:1/);
  });
});
