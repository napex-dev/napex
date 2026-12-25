import { describe, expect, it } from 'vitest';
import { napex } from '../../../test/command-run.ts';
import { put } from '../../../test/cli-process.ts';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const project = () => {
  const dir = mkdtempSync(join(tmpdir(), 'napex-check-command-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  put(dir, 'force-app/main/default/classes/Svc.cls', 'public class Svc { public static void go() { Other o = new Other(); } }');
  return dir;
};

describe('napex check', () => {
  it('prints what is missing, with the files under --references, and writes the manifest', async () => {
    const dir = project();
    const r = await napex(dir, ['check', '--references', '--package-xml', 'package.xml']);
    expect(r.stdout).toContain('missing class Other');
    expect(r.stdout).toContain('force-app/main/default/classes/Svc.cls');
    expect(r.stdout).toContain('wrote package.xml');
    expect(r.stdout).toContain('1 missing');
    expect(existsSync(join(dir, 'package.xml'))).toBe(true);
    expect(r.status).toBe(3);
  });

  it('never takes the word after --fetch-missing for the folder: that is refused, naming the = form', async () => {
    const dir = project();
    const r = await napex(dir, ['check', '--fetch-missing', 'fetched']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--fetch-missing=<folder>');
    expect(existsSync(join(dir, 'fetched'))).toBe(false);
  });
});
