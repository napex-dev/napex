import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fakeClasses, FlagError, openProject, resolveProjectFlags, packageStubs } from '@napex/project';

function put(dir: string, path: string, body: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
}

const SIGNATURES = JSON.stringify({ namespace: 'Acme', classes: [{ name: 'Svc', constructors: [], methods: [], properties: [], inner: [] }] });

function project() {
  const dir = mkdtempSync(join(tmpdir(), 'napex-pkgflags-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }], sourceApiVersion: '68.0' }));
  mkdirSync(join(dir, 'force-app'));
  put(dir, 'libs/Acme.signatures.json', SIGNATURES);
  put(dir, 'fakes/Acme/Svc.cls', "global class Svc { global static String name() { return 'fake'; } }");
  return dir;
}

describe('--package and --fakes', () => {
  it('are project flags, relative to the file or folder that names them', () => {
    const dir = project();
    put(dir, '.napexrc', '--package libs/Acme.signatures.json\n--fakes fakes\n');
    const flags = resolveProjectFlags({ argv: [], accepts: ['--package', '--fakes'], folder: dir, env: {}, home: join(dir, 'h'), configHome: join(dir, 'c') });
    expect(flags.packages).toEqual([join(dir, 'libs/Acme.signatures.json')]);
    expect(flags.fakes).toBe(join(dir, 'fakes'));
  });

  it('openProject loads the package as a stub and the fakes under the package namespace', () => {
    const dir = project();
    const opened = openProject(dir, { packages: [join(dir, 'libs/Acme.signatures.json')], fakes: join(dir, 'fakes') });
    expect(packageStubs(opened)).toHaveLength(1);
    expect(fakeClasses(opened).map((c) => c.name)).toEqual(['Svc']);
    expect(opened.classes.has('acme.svc')).toBe(true);
  });

  it('openProject has no packages without the flag', () => {
    expect(packageStubs(openProject(project()))).toEqual([]);
  });

  it('refuses a JSON file that is no signatures file, and a fakes folder that is not there', () => {
    const dir = project();
    expect(() => openProject(dir, { packages: [join(dir, 'sfdx-project.json')] })).toThrow(FlagError);
    expect(() => openProject(dir, { packages: [join(dir, 'sfdx-project.json')] })).toThrow('is not a package signatures file');
    expect(() => openProject(dir, { fakes: join(dir, 'nope') })).toThrow(`no such folder: ${join(dir, 'nope')}`);
    expect(() => openProject(dir, { fakes: join(dir, 'libs/Acme.signatures.json') })).toThrow('no such folder');
  });

  it('names the file when it is missing', () => {
    expect(() => openProject(project(), { packages: ['/nope/x.json'] })).toThrow('/nope/x.json');
  });
});
