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

  it('reaches a trigger the parser rejects by the object in its first line, so its parse error shows', () => {
    const p = project({
      'WidgetTest.cls': '@IsTest class WidgetTest { @IsTest static void t() { insert new Widget__c(); } }',
      'WidgetTrigger.trigger': 'trigger WidgetTrigger on Widget__c (before insert) { Integer x = ; }',
    });
    const units = reachable(p, 'WidgetTest');
    expect(units.find((u) => u.kind === 'trigger')?.parseError?.message).toMatch(/WidgetTrigger\.trigger/);
    expect(gaps(units)).toEqual([]);
  });
});
