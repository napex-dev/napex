// The yardstick: the command that says whether a change altered a result or made Napex slower, run on two fake checkouts and fake clones.

import { chmodSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { folderWith, git, runScript, write } from '../repo-script.ts';

const FAKE_NAPEX = `#!/bin/sh
root=$(cd "$(dirname "$0")/.." && pwd)
if [ -f "$root/slow" ]; then sleep 0.2; fi
case "$1" in
  test) cat "$root/answers/$(basename "$PWD").json" ;;
  conformance) if [ -n "$3" ]; then cat "$root/answers/conformance.json"; else cat "$root/answers/conformance.txt"; fi ;;
  run) ;;
esac
`;

interface Class {
  status: string;
  methods: Record<string, string>;
}

const testRun = (classes: Record<string, Class>) =>
  JSON.stringify({
    summary: {},
    classes: Object.entries(classes).map(([className, { status, methods }]) => ({ className, status, methods: Object.entries(methods).map(([name, outcome]) => ({ name, outcome, message: outcome === 'Pass' ? null : 'no' })) })),
  });
const conformanceRun = (passed: string[], failures: object[] = []) => JSON.stringify({ summary: {}, passed, failures });
const sample = (methods: Record<string, string>, status = 'pass') => testRun({ Sample_Test: { status, methods } });
const BROKEN: Class = { status: 'compile-error', methods: {} };

function yardstick() {
  const clones = mkdtempSync(join(tmpdir(), 'napex-clones-'));
  for (const name of ['NebulaLogger', 'npsp']) {
    write(clones, { [`${name}/sfdx-project.json`]: '{}' });
    git(join(clones, name), 'init', '--quiet');
  }
  const checkout = () => {
    const root = folderWith({
      'bin/napex': FAKE_NAPEX,
      'answers/NebulaLogger.json': sample({ saves: 'Pass', reads: 'Pass' }),
      'answers/npsp.json': testRun({ Sample_Test: { status: 'fail', methods: { rollsUp: 'Fail' } }, Late_Test: BROKEN }),
      'answers/conformance.json': conformanceRun(['dml/001.apex', 'dml/002.apex']),
    });
    chmodSync(join(root, 'bin/napex'), 0o755);
    return root;
  };
  const [against, root] = [checkout(), checkout()];
  return {
    against,
    root,
    run: () => runScript('yardstick.mjs', clones, '--against', against, '--root', root),
    answer: (name: string, text: string) => write(root, { [`answers/${name}.json`]: text }),
  };
}

describe.skipIf(process.platform === 'win32')('the yardstick (skipped on Windows, which cannot start bin/napex)', () => {
  it('passes when both checkouts answer alike, and says how sure each time is', () => {
    const r = yardstick().run();
    expect(r.stdout).toContain('NebulaLogger: passes 2 -> 2, lost 0, gained 0');
    expect(r.stdout).toContain('No result lost');
    expect(r.stdout).toMatch(/NebulaLogger warm .*[+-]\d+\.\d% \(rounds [+-]\d+\.\d% to [+-]\d+\.\d%, slower in \d+ of \d+\)/);
  });

  it('counts a method that stopped passing and a class that stopped running as lost, and fails', () => {
    const y = yardstick();
    y.answer('NebulaLogger', sample({ saves: 'Fail', reads: 'Pass' }, 'fail'));
    y.answer('npsp', testRun({ Sample_Test: BROKEN, Late_Test: BROKEN }));
    y.answer('conformance', conformanceRun(['dml/001.apex'], [{ id: 'dml/002.apex', status: 'not-implemented', feature: 'upsert' }]));
    const r = y.run();
    expect(r.stdout).toContain('LOST    NebulaLogger Sample_Test.saves: Pass -> Fail: no');
    expect(r.stdout).toContain('LOST    npsp Sample_Test: fail -> compile-error');
    expect(r.stdout).toContain('LOST    cases dml/002.apex: pass -> not-implemented: upsert');
    expect(r.stdout).toContain('NebulaLogger: passes 2 -> 1, lost 1, gained 0');
    expect(r.stdout).toContain('FAILED: 3 results lost');
    expect(r.status).toBe(1);
  });

  it('counts a class that now runs as gained passes and nothing lost, whatever its other methods do', () => {
    const y = yardstick();
    y.answer('npsp', testRun({ Sample_Test: { status: 'fail', methods: { rollsUp: 'Fail' } }, Late_Test: { status: 'fail', methods: { passes: 'Pass', fails: 'Fail' } } }));
    y.answer('conformance', conformanceRun(['dml/001.apex', 'dml/002.apex', 'dml/003.apex']));
    const r = y.run();
    expect(r.stdout).toContain('gained  npsp Late_Test.passes: (none) -> Pass');
    expect(r.stdout).toContain('changed npsp Late_Test.fails: (none) -> Fail: no');
    expect(r.stdout).toContain('gained  cases dml/003.apex: (none) -> pass');
    expect(r.stdout).toContain('npsp: passes 0 -> 1, lost 0, gained 1');
    expect(r.stdout).toContain('cases: passes 2 -> 3, lost 0, gained 1');
    expect(r.stdout).toContain('No result lost');
  });

  it('counts a passing case that is gone as lost', () => {
    const y = yardstick();
    y.answer('conformance', conformanceRun(['dml/001.apex']));
    const r = y.run();
    expect(r.stdout).toContain('LOST    cases dml/002.apex: pass -> (none)');
    expect(r.status).toBe(1);
  });

  it('fails on a time over its limit against the other checkout', () => {
    const y = yardstick();
    write(y.root, { slow: '' });
    const r = y.run();
    expect(r.stdout).toMatch(/script .*slower in (\d+) of \1\) .*OVER THE LIMIT/);
    expect(r.status).toBe(1);
  });

  it('reads the passing cases of a checkout whose report does not list them from its text', () => {
    const y = yardstick();
    write(y.against, { 'answers/conformance.json': JSON.stringify({ summary: {}, failures: [] }), 'answers/conformance.txt': ' ✓ dml/001.apex  3 ms\n ✓ dml/002.apex\n' });
    expect(y.run().stdout).toContain('cases: passes 2 -> 2, lost 0, gained 0');
  });
});

describe('the yardstick without its checkouts', () => {
  it('cannot judge without a checkout to compare against', () => {
    const r = runScript('yardstick.mjs', tmpdir(), '--root', tmpdir());
    expect(r.stderr).toContain('--against <checkout>');
    expect(r.status).toBe(2);
  });
});
