import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { PackageSignatures } from '@napex/managed';
import { writeSignatures } from '../src/packages.ts';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main, put } from './cli-process.ts';


const SIGS: PackageSignatures = { namespace: 'Acme', classes: [{ name: 'Svc', constructors: [], methods: [{ name: 'greet', static: true, params: [], returns: 'String' }], properties: [], inner: [] }] };

function project(rc: string) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-pkgcli-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }], sourceApiVersion: '68.0' }));
  mkdirSync(join(dir, 'force-app/main/default/classes'), { recursive: true });
  put(dir, '.napexrc', rc);
  return dir;
}

const napex = (cwd: string, ...args: string[]) =>
  spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, ...args], { cwd, encoding: 'utf8' });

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

describe('--package and --fakes', () => {
  const CLASSES = 'force-app/main/default/classes';
  const TEST = `@IsTest class PkgTest { @IsTest static void t() { System.assertEquals(null, Acme.Svc.greet()); } }`;

  it('a package method returns null from the stub', () => {
    const dir = project('--package acme.json\n');
    put(dir, 'acme.json', JSON.stringify(SIGS));
    put(dir, `${CLASSES}/PkgTest.cls`, TEST);
    const r = napex(dir, 'test', 'PkgTest', '--json');
    expect(r.stderr).toBe('');
    expect(JSON.parse(r.stdout).methods.map((m: { outcome: string }) => m.outcome)).toEqual(['Pass']);
  });

  it('a fake overrides a stub method', () => {
    const dir = project('--package acme.json\n--fakes fakes\n');
    put(dir, 'acme.json', JSON.stringify(SIGS));
    put(dir, 'fakes/Acme/Svc.cls', "global class Svc { global static String greet() { return 'hi'; } }");
    put(dir, `${CLASSES}/PkgTest.cls`, TEST.replace('null,', "'hi',"));
    const r = napex(dir, 'test', 'PkgTest', '--json');
    expect(r.stderr).toBe('');
    expect(JSON.parse(r.stdout).methods.map((m: { outcome: string }) => m.outcome)).toEqual(['Pass']);
  });
});

describe('napex fake', () => {
  it('writes into the rc fakes folder and refuses to overwrite without --force', () => {
    const dir = project('--package acme.json\n--fakes fakes\n');
    put(dir, 'acme.json', JSON.stringify(SIGS));
    const first = napex(dir, 'fake', 'Acme.Svc');
    expect(first.status).toBe(0);
    expect(readFileSync(join(dir, 'fakes/Acme/Svc.cls'), 'utf8')).toContain('greet');
    writeFileSync(join(dir, 'fakes/Acme/Svc.cls'), '// mine');
    const again = napex(dir, 'fake', 'Acme.Svc');
    expect(again.status).toBe(1);
    expect(again.stderr).toContain('--force');
    expect(readFileSync(join(dir, 'fakes/Acme/Svc.cls'), 'utf8')).toBe('// mine');
    expect(napex(dir, 'fake', 'Acme.Svc', '--force').status).toBe(0);
    expect(readFileSync(join(dir, 'fakes/Acme/Svc.cls'), 'utf8')).toContain('greet');
  });
});
