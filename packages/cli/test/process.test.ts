// The real process: its exit codes, what it writes to each stream, the preload and the worker threads.
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cliArgs, put } from './cli-process.ts';

const project = (classes: Record<string, string>) => {
  const dir = mkdtempSync(join(tmpdir(), 'napex-process-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [name, body] of Object.entries(classes)) put(dir, `force-app/main/default/classes/${name}.cls`, body);
  return dir;
};
const napex = (cwd: string, ...args: string[]) => spawnSync(process.execPath, [...cliArgs(), ...args], { cwd, encoding: 'utf8', env: { ...process.env, NAPEX_NO_RC: '1', NO_COLOR: '1' }, timeout: 60_000 });

const dir = project({
  PassTest: '@IsTest class PassTest { @IsTest static void t() { System.assert(true); } }',
  FailTest: '@IsTest class FailTest { @IsTest static void t() { System.assert(false); } }',
});

describe('the napex process', () => {
  it('exits 0 for a passing run and 1 for a failing one, with JSON alone on stdout from worker threads', () => {
    const passed = napex(dir, 'test', 'PassTest');
    expect([passed.stderr, passed.status]).toEqual(['', 0]);
    const all = napex(dir, 'test', '--all', '--jobs', '2', '--json');
    expect([all.stderr, all.status]).toEqual(['', 1]);
    expect(JSON.parse(all.stdout).classes.map((c: { status: string }) => c.status)).toEqual(['fail', 'pass']);
  });

  it('exits 2 with one line for a folder that is no project, and with the usage for no command', () => {
    const bare = mkdtempSync(join(tmpdir(), 'napex-bare-'));
    const refused = napex(bare, 'test', 'FooTest');
    expect(refused.status).toBe(2);
    expect(refused.stderr.trim().split('\n')).toHaveLength(1);
    expect(refused.stderr).toContain(bare);
    const nothing = napex(dir);
    expect(nothing.status).toBe(2);
    expect(nothing.stderr).toContain('usage');
    const unknown = napex(dir, 'test', 'PassTest', '--enhanced-mail=off');
    expect(unknown.status).toBe(2);
    expect(unknown.stderr).toContain('unknown flag --enhanced-mail');
    expect(unknown.stderr).toContain('--enhanced-email');
  });

  it('exits 3 when check finds missing metadata, and 0 when it finds nothing', () => {
    expect(napex(dir, 'check').status).toBe(0);
    expect(napex(project({ Svc: 'public class Svc { public static void go() { Other o = new Other(); } }' }), 'check').status).toBe(3);
  });
});
