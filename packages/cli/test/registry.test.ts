import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMMANDS, commandOf } from '../src/commands.ts';
import { OWN_FLAGS, splitArgv } from '../src/flags.ts';
import { invocationOf } from '../src/invocation.ts';
import { usageText } from '../src/usage.ts';

describe('the command registry', () => {
  it('names every command once, and every flag it takes is a known flag', () => {
    expect(new Set(COMMANDS.map((c) => c.name)).size).toBe(COMMANDS.length);
    for (const c of COMMANDS) for (const f of c.flags) expect(OWN_FLAGS, `${c.name} takes ${f}`).toHaveProperty([f]);
  });

  it('finds a command by its one or two words', () => {
    expect(commandOf(['test', 'FooTest'])!.name).toBe('test');
    expect(commandOf(['cache', 'clear'])!.name).toBe('cache clear');
    expect(commandOf(['conformance', 'record', 'x'])!.name).toBe('conformance record');
    expect(commandOf(['conformance'])).toBeUndefined();
  });

  it('prints the usage line of every command', () => {
    for (const c of COMMANDS) expect(usageText()).toContain(c.usage[0]);
  });
});

describe('a command line', () => {
  const env = { NAPEX_NO_RC: '1' };
  const test = COMMANDS.find((c) => c.name === 'test')!;

  it('splits words from flags and the values of value flags', () => {
    expect(splitArgv(['test', 'A', '--seed', 'dir', 'B', '--all', '--jobs=2', '--source', 'ns=libs']).words).toEqual(['test', 'A', 'B']);
  });

  it('gives a command its words after its name, and its flags', () => {
    const inv = invocationOf(test, ['test', 'A', 'B', '--seed', 'dir', '--jobs=3', '--verbose'], { cwd: '/tmp', env });
    expect(inv.args).toEqual(['A', 'B']);
    expect(inv.value('--seed')).toBe('dir');
    expect(inv.value('--jobs')).toBe('3');
    expect(inv.verbose).toBe(true);
    expect(inv.json).toBe(false);
  });

  it('takes the org a recording writes to from the command line only', () => {
    const home = mkdtempSync(join(tmpdir(), 'napex-home-'));
    writeFileSync(join(home, '.napexrc'), '--target-org my-dev-scratch\n');
    const orgOf = (name: string, ...more: string[]) => invocationOf(commandOf(name.split(' '))!, [...name.split(' '), ...more], { cwd: home, home, configHome: home, env: {} }).value('--target-org');
    expect(orgOf('check')).toBe('my-dev-scratch');
    expect(orgOf('conformance record')).toBeUndefined();
    expect(orgOf('conformance record', '--target-org', 'named')).toBe('named');
  });

  it('refuses a flag the command does not take, and --variant on any', () => {
    expect(() => invocationOf(test, ['test', 'A', '--force'], { cwd: '/tmp', env })).toThrow('unknown flag --force');
    expect(() => invocationOf(test, ['test', 'A', '--variant', 'x'], { cwd: '/tmp', env })).toThrow('unknown flag --variant');
  });
});
