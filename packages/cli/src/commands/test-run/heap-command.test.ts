import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { put } from '../../../test/cli-process.ts';
import { napex as run } from '../../../test/command-run.ts';

const CLASSES = 'force-app/main/default/classes';
const HOLD = "List<String> held = new List<String>(); for (Integer i = 0; i < 600; i++) held.add('abcdefghij'.repeat(10000));";

const dir = mkdtempSync(join(tmpdir(), 'napex-heap-'));
put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
put(dir, `${CLASSES}/HoldsTest.cls`, `@IsTest class HoldsTest { @IsTest static void tooMuch() { ${HOLD} } @IsTest static void little() { String s = 'a'; } }`);
put(dir, `${CLASSES}/SetupTest.cls`, `@IsTest class SetupTest { @TestSetup static void fill() { ${HOLD} } @IsTest static void t() { System.assert(true); } }`);
put(dir, 'hold.apex', HOLD);

const napex = (...args: string[]) => run(dir, args, { NAPEX_NO_RC: '1' });
const json = async (...args: string[]) => JSON.parse((await napex(...args, '--json')).stdout);
const peaks = (result: { classes: { methods: { name: string; peakHeap?: number }[] }[] }) => Object.fromEntries(result.classes[0]!.methods.map((m) => [m.name, m.peakHeap]));

describe('--heap', () => {
  it('warns by default, keeps the result and gives the peak of each test', async () => {
    const result = await json('test', 'HoldsTest');
    expect(result.summary.methods).toMatchObject({ pass: 2, fail: 0 });
    expect(result.warnings).toEqual(['HoldsTest.tooMuch: about 60 MB heap, limit 10 MB (approximate)']);
    expect(peaks(result).tooMuch).toBeGreaterThan(59_000_000);
    expect(peaks(result).little).toBeLessThan(1000);
  });

  it('warns about a @TestSetup and a script', async () => {
    expect((await json('test', 'SetupTest')).warnings).toEqual(['SetupTest @TestSetup: about 60 MB heap, limit 10 MB (approximate)']);
    const script = await napex('run', 'hold.apex');
    expect(script.stdout + script.stderr).toContain('hold.apex: about 60 MB heap, limit 10 MB (approximate)');
  });

  it('fails the test under strict', async () => {
    const result = await json('test', 'HoldsTest', '--heap', 'strict');
    expect(result.summary.methods).toMatchObject({ pass: 1, fail: 1 });
    const [failed] = result.classes[0].methods.filter((m: { outcome: string }) => m.outcome === 'Fail');
    expect(failed.message).toMatch(/^System\.LimitException: Apex heap size too large: \d+$/);
  });

  it('counts nothing when off', async () => {
    const result = await json('test', 'HoldsTest', '--heap', 'off');
    expect(result.warnings).toEqual([]);
    expect(peaks(result)).toEqual({ tooMuch: undefined, little: undefined });
  });

  it('refuses another mode', async () => {
    const refused = await napex('test', 'HoldsTest', '--heap', 'loud');
    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain('--heap needs strict, warn or off, got loud');
  });
});
