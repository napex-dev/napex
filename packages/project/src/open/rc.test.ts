import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject, PROJECT_FLAGS, reachable, resolveFlags, resolveProjectFlags } from '@napex/project';

function put(dir: string, path: string, body: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
}

function layout() {
  const root = mkdtempSync(join(tmpdir(), 'napex-rc-'));
  const where = { configHome: join(root, 'config'), home: join(root, 'home'), folder: join(root, 'project') };
  put(root, 'project/sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }], sourceApiVersion: '68.0' }));
  mkdirSync(join(root, 'config'));
  mkdirSync(join(root, 'home'));
  return { root, ...where, rc: { user: join(root, 'config/napex/.napexrc'), home: join(root, 'home/.napexrc'), project: join(root, 'project/.napexrc') } };
}

const ACCEPTS = ['--locale', '--source', '--package', '--json'];

describe('.napexrc', () => {
  it('layers user config < home < project < command line, one flag winning over the next', () => {
    const l = layout();
    put(l.root, 'config/napex/.napexrc', '--locale user\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: {} }).locale).toBe('user');
    put(l.root, 'home/.napexrc', '--locale home\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: {} }).locale).toBe('home');
    put(l.root, 'project/.napexrc', '--locale project\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: {} }).locale).toBe('project');
    expect(resolveProjectFlags({ ...l, argv: ['--locale', 'cli'], accepts: ACCEPTS, env: {} }).locale).toBe('cli');
  });

  it('takes a value after = as that value, and leaves the next word alone', () => {
    const l = layout();
    const flags = resolveProjectFlags({ ...l, argv: ['--locale=da_DK', 's.apex', '--package=--odd.json'], accepts: ACCEPTS, env: {} });
    expect(flags.locale).toBe('da_DK');
    expect(flags.packages).toEqual([join(l.folder, '--odd.json')]);
  });

  it('ignores comments, blank lines and lines that do not start with a dash', () => {
    const l = layout();
    put(l.root, 'project/.napexrc', '# a comment\n\n   \nlocale nope\n  --locale   da_DK  \n# --locale other\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: {} }).locale).toBe('da_DK');
  });

  it('is skipped altogether by NAPEX_NO_RC', () => {
    const l = layout();
    put(l.root, 'project/.napexrc', '--locale da_DK\n--source btcdev=libs\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: { NAPEX_NO_RC: '1' } })).toEqual({});
  });

  it('ignores a file flag the command does not take, and refuses one on the command line', () => {
    const l = layout();
    put(l.root, 'project/.napexrc', '--locale da_DK\n--bogus 1\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ['--json'], env: {} })).toEqual({});
    expect(() => resolveProjectFlags({ ...l, argv: ['--locale', 'x'], accepts: ['--json'], env: {} })).toThrow('unknown flag --locale');
    expect(() => resolveProjectFlags({ ...l, argv: ['--bogus'], accepts: ACCEPTS, env: {} })).toThrow('unknown flag --bogus');
  });

  it('has no free-standing --variant: variants are chosen by the setting flags', () => {
    const l = layout();
    put(l.root, 'project/.napexrc', '--variant person-accounts\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: Object.keys(PROJECT_FLAGS), env: {} })).toEqual({});
    expect(Object.keys(PROJECT_FLAGS)).not.toContain('--variant');
  });

  it('resolves a namespaced source folder against the file that names it, and the command line against the working folder', () => {
    const l = layout();
    put(l.root, 'project/.napexrc', '--source btcdev=libs/btcdev\n--source other=libs/other\n');
    const fromFile = resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: {} });
    expect(fromFile.sources).toEqual([
      { namespace: 'btcdev', path: join(l.folder, 'libs/btcdev') },
      { namespace: 'other', path: join(l.folder, 'libs/other') },
    ]);
    const fromCli = resolveProjectFlags({ ...l, argv: ['--source', 'btcdev=lib'], accepts: ACCEPTS, env: {} });
    expect(fromCli.sources).toEqual([{ namespace: 'btcdev', path: join(l.folder, 'lib') }]);
    expect(() => resolveProjectFlags({ ...l, argv: ['--source', 'libs'], accepts: ACCEPTS, env: {} })).toThrow('--source needs <namespace>=<folder>');
  });

  it('reads `--source =folder` as a folder of the project\'s own classes, with no namespace', () => {
    const l = layout();
    put(l.root, 'project/.napexrc', '--source =libs/own\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: {} }).sources).toEqual([{ path: join(l.folder, 'libs/own') }]);
  });

  it('adds the --source and --package values of every file, later files after earlier ones', () => {
    const l = layout();
    put(l.root, 'config/napex/.napexrc', '--source a=libs/a\n--package one.json\n');
    put(l.root, 'home/.napexrc', '--source b=libs/b\n');
    put(l.root, 'project/.napexrc', '--source c=libs/c\n--package two.json\n--package three.json\n');
    const flags = resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: {} });
    expect(flags.sources!.map((s) => s.namespace)).toEqual(['a', 'b', 'c']);
    expect(flags.packages).toEqual([join(l.root, 'config/napex/one.json'), join(l.folder, 'two.json'), join(l.folder, 'three.json')]);
  });

  it('replaces what the files gave a repeatable flag with the command line values of that flag, and only that flag', () => {
    const l = layout();
    put(l.root, 'home/.napexrc', '--source b=libs/b\n--package one.json\n');
    put(l.root, 'project/.napexrc', '--source c=libs/c\n');
    const flags = resolveProjectFlags({ ...l, argv: ['--source', 'd=lib/d'], accepts: ACCEPTS, env: {} });
    expect(flags.sources).toEqual([{ namespace: 'd', path: join(l.folder, 'lib/d') }]);
    expect(flags.packages).toEqual([join(l.home, 'one.json')]);
  });

  it('lets the last file win a scalar flag', () => {
    const l = layout();
    put(l.root, 'home/.napexrc', '--locale da_DK\n');
    put(l.root, 'project/.napexrc', '--locale de_DE\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: {} }).locale).toBe('de_DE');
  });

  it('lets openProject resolve btcdev.Foo from a source folder in .napexrc', () => {
    const l = layout();
    put(l.root, 'project/libs/btcdev/Foo.cls', 'public class Foo { public static Integer one() { return 1; } }');
    put(l.root, 'project/force-app/FooTest.cls', '@IsTest class FooTest { @IsTest static void t() { System.assertEquals(1, btcdev.Foo.one()); } }');
    put(l.root, 'project/.napexrc', '--source btcdev=libs/btcdev\n');
    const flags = resolveProjectFlags({ ...l, argv: [], accepts: ACCEPTS, env: {} });
    const project = openProject(l.folder, flags);
    expect(project.classes.get('btcdev.foo')?.namespace).toBe('btcdev');
    expect(reachable(project, 'FooTest').map((u) => u.name).sort()).toEqual(['Foo', 'FooTest']);
  });
});

describe('--leave-out', () => {
  const given = (...argv: string[]) => resolveProjectFlags({ ...layout(), argv, accepts: ['--leave-out'], env: {} }).leaveOut;

  it('names one thing each time it is given, on the command line and in a .napexrc', () => {
    expect(given()).toBeUndefined();
    expect(given('--leave-out', 'Flow:One', '--leave-out=Flow:Two')).toEqual(['Flow:One', 'Flow:Two']);
    const l = layout();
    put(l.root, 'project/.napexrc', '--leave-out Flow:One\n--leave-out "Flow:Two"\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ['--leave-out'], env: {} }).leaveOut).toEqual(['Flow:One', 'Flow:Two']);
    put(l.root, 'project/.napexrc', '--leave-out "EscalationRule:Case.Late cases"\n--leave-out EntitlementProcess:Gold\n');
    expect(resolveProjectFlags({ ...l, argv: [], accepts: ['--leave-out'], env: {} }).leaveOut).toEqual(['EscalationRule:Case.Late cases', 'EntitlementProcess:Gold']);
  });

  it('refuses a name without a type it knows', () => {
    for (const wrong of ['One', 'Flow:', 'Trigger:One']) expect(() => given('--leave-out', wrong)).toThrow(`--leave-out needs <Type>:<name>, such as Flow:My_Flow, got ${wrong}`);
  });
});

describe('the flags of a command that are not project flags', () => {
  const OWN = { '--seed': { path: true }, '--jobs': {} };

  it('come from .napexrc when the command takes them, the last file winning, a path against its file', () => {
    const l = layout();
    put(l.root, 'home/.napexrc', '--seed org-data\n--jobs 2\n');
    put(l.root, 'project/.napexrc', '--seed data\n');
    const { own } = resolveFlags({ ...l, argv: [], accepts: ['--seed', '--jobs'], own: OWN, env: {} });
    expect(own).toEqual({ '--seed': join(l.folder, 'data'), '--jobs': '2' });
  });

  it('are ignored from a file when the command does not take them', () => {
    const l = layout();
    put(l.root, 'project/.napexrc', '--seed data\n--jobs 2\n');
    const { own } = resolveFlags({ ...l, argv: [], accepts: ['--jobs'], own: OWN, env: {} });
    expect(own).toEqual({ '--jobs': '2' });
  });

  it('are not read from files under NAPEX_NO_RC', () => {
    const l = layout();
    put(l.root, 'project/.napexrc', '--seed data\n');
    expect(resolveFlags({ ...l, argv: [], accepts: ['--seed'], own: OWN, env: { NAPEX_NO_RC: '1' } }).own).toEqual({});
  });
});
