import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { put } from '../../../test/cli-process.ts';
import { napex } from '../../../test/command-run.ts';

const MAIN = 'force-app/main/default';
const dir = mkdtempSync(join(tmpdir(), 'napex-leave-out-'));
put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
put(dir, `${MAIN}/flows/Stops.flow-meta.xml`, '<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><label>Stops</label><processType>AutoLaunchedFlow</processType><status>Active</status><screens><name>Step</name></screens><start><connector><targetReference>Step</targetReference></connector><object>Account</object><recordTriggerType>Create</recordTriggerType><triggerType>RecordAfterSave</triggerType></start></Flow>');
put(dir, `${MAIN}/classes/SaveTest.cls`, "@IsTest class SaveTest { @IsTest static void saves() { insert new Account(Name = 'a'); } @IsTest static void plain() {} }");
put(dir, `${MAIN}/classes/OtherTest.cls`, '@IsTest class OtherTest { @IsTest static void t() {} }');
put(dir, 'save.apex', "insert new Account(Name = 'a');");

const OFFER = 'To run without it: --leave-out Flow:Stops';
const LEAVE = ['--leave-out', 'Flow:Stops'];

describe('napex test', () => {
  it.each([[['SaveTest']], [['SaveTest', 'OtherTest']]])('names the flag at the Gap of a flow, for %s', async (targets) => {
    const { stdout, status } = await napex(dir, ['test', ...targets]);
    expect(stdout).toContain(OFFER);
    expect(status).toBe(1);
  });

  it('marks the test that would have started a flow left out, in one class', async () => {
    const { stdout, status } = await napex(dir, ['test', 'SaveTest', ...LEAVE]);
    expect(stdout).toMatch(/✓ saves .*\n {3}left out: Flow:Stops/);
    expect(stdout).toContain('2 passed · 1 of them with something left out');
    expect(status).toBe(0);
  });

  it('marks it among several classes', async () => {
    const { stdout } = await napex(dir, ['test', '--all', ...LEAVE]);
    expect(stdout).toMatch(/Left out[\s\S]*Flow:Stops\n {5}1 test: SaveTest\.saves/);
  });

  it('marks it in --json', async () => {
    const { stdout } = await napex(dir, ['test', 'SaveTest', '--json', ...LEAVE]);
    const { classes, summary } = JSON.parse(stdout) as { classes: { methods: { name: string; leftOut?: string[] }[] }[]; summary: { methods: { leftOut: number } } };
    expect(classes[0]!.methods.map((m) => [m.name, m.leftOut])).toEqual([['plain', undefined], ['saves', ['Flow:Stops']]]);
    expect(summary.methods.leftOut).toBe(1);
  });
});

describe('napex run', () => {
  it('names the flag at the Gap, and warns when the flow was left out', async () => {
    expect((await napex(dir, ['run', 'save.apex'])).stdout).toContain(OFFER);
    const { stderr, status } = await napex(dir, ['run', 'save.apex', ...LEAVE]);
    expect(stderr).toContain('Flow:Stops was left out');
    expect(status).toBe(0);
  });
});
