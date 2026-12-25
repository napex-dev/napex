import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { PackageSignatures } from '@napex/apex-classes';
import { writeSignatures } from './signature-files.ts';
import { put } from '../../../test/cli-process.ts';
import { napex as run } from '../../../test/command-run.ts';


const SIGS: PackageSignatures = { namespace: 'Acme', classes: [{ name: 'Svc', constructors: [], methods: [{ name: 'greet', static: true, params: [], returns: 'String' }], properties: [], inner: [] }] };

function project(rc: string) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-pkgcli-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }], sourceApiVersion: '68.0' }));
  mkdirSync(join(dir, 'force-app/main/default/classes'), { recursive: true });
  put(dir, '.napexrc', rc);
  return dir;
}

const napex = (cwd: string, ...args: string[]) => run(cwd, args, {});

describe('package add --output', () => {
  it('writes the pulled signatures to the named file, with no config file', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'napex-out-'));
    const seen: string[] = [];
    const { file } = await writeSignatures(async (org, ns) => (seen.push(org, ns), SIGS), 'myorg', 'Acme', join(dir, 'deep/acme.json'));
    expect(seen).toEqual(['myorg', 'Acme']);
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(SIGS);
    expect(existsSync(join(dir, 'napex.json'))).toBe(false);
  });
});

describe('napex fake', () => {
  it('writes into the rc fakes folder and refuses to overwrite without --force', async () => {
    const dir = project('--package acme.json\n--fakes fakes\n');
    put(dir, 'acme.json', JSON.stringify(SIGS));
    const first = await napex(dir, 'fake', 'Acme.Svc');
    expect(first.status).toBe(0);
    expect(readFileSync(join(dir, 'fakes/Acme/Svc.cls'), 'utf8')).toContain('greet');
    writeFileSync(join(dir, 'fakes/Acme/Svc.cls'), '// mine');
    const again = await napex(dir, 'fake', 'Acme.Svc');
    expect(again.status).toBe(1);
    expect(again.stderr).toContain('--force');
    expect(readFileSync(join(dir, 'fakes/Acme/Svc.cls'), 'utf8')).toBe('// mine');
    expect((await napex(dir, 'fake', 'Acme.Svc', '--force')).status).toBe(0);
    expect(readFileSync(join(dir, 'fakes/Acme/Svc.cls'), 'utf8')).toContain('greet');
  });
});
