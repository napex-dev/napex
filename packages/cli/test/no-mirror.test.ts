import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main, put } from './cli-process.ts';

// There is no org mirror (docs/adr/0029): one way to get a schema, and the old setup says so.

function sfdx(files: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-nomirror-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}
const napex = (cwd: string, ...args: string[]) => spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, ...args], { cwd, encoding: 'utf8' });

const CLASSES = 'force-app/main/default/classes';

describe('the commands of the mirror', () => {
  it('org mock and validate are unknown commands with a hint to what replaced them', () => {
    const dir = sfdx();
    const mock = napex(dir, 'org', 'mock', '--from-org', 'dev');
    expect(mock.status).toBe(2);
    expect(mock.stderr.trim().split('\n')).toHaveLength(1);
    expect(mock.stderr).toMatch(/org mock is gone.*standard schema/);
    const validate = napex(dir, 'validate');
    expect(validate.status).toBe(2);
    expect(validate.stderr).toMatch(/validate is gone.*napex check/);
  });

  it('--project and --classes are gone, with a hint', () => {
    const dir = sfdx();
    for (const flag of ['--project', '--classes']) {
      const r = napex(dir, 'test', 'OneTest', flag, 'x');
      expect(r.status).toBe(2);
      expect(r.stderr).toContain(`${flag} is gone`);
    }
  });
});

describe('without a mirror', () => {
  it('an anonymous script reads a field that a class reads, one the building user could not see', () => {
    const dir = sfdx({ [`${CLASSES}/Reader.cls`]: 'public class Reader { public static Object name(Account a) { return a.CompareName; } }' });
    put(dir, 'script.apex', "Account a = new Account(Name = 'x');\nSystem.debug(a.CompareName);\nSystem.debug(Reader.name(a));");
    const r = napex(dir, 'run', 'script.apex', '--json');
    expect(JSON.parse(r.stdout)).toMatchObject({ compiled: true, exception: null });
    expect(r.status).toBe(0);
  });

  it('gaps opens the project from the working folder, with the flags of .napexrc', () => {
    const dir = sfdx({ [`${CLASSES}/OneTest.cls`]: '@IsTest class OneTest { @IsTest static void t() { System.assert(true); } }' });
    put(dir, '.napexrc', '--person-accounts\n');
    const r = napex(dir, 'gaps', 'OneTest', '--json');
    expect(JSON.parse(r.stdout)).toMatchObject({ root: 'OneTest', classes: 1, gaps: [] });
    expect(r.status).toBe(0);
    // Without a test class it scans the whole project.
    const whole = napex(dir, 'gaps', '--json');
    expect(JSON.parse(whole.stdout)).toMatchObject({ root: null, classes: 1, gaps: [], missing: [] });
    expect(whole.status).toBe(0);
  });
});
