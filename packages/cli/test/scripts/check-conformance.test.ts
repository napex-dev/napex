// The ratchet on the conformance cases: what is listed as not matching, and how, may only become a match.

import { describe, expect, it } from 'vitest';
import { folderWith, runScript } from '../repo-script.ts';

const check = (known: Record<string, string>, failures: object[]) => {
  const root = folderWith({
    'packages/conformance/known-gaps.json': JSON.stringify(known),
    'packages/cli/src/preload.mjs': '',
    'packages/cli/src/main.ts': `console.log(${JSON.stringify(JSON.stringify({ summary: {}, passed: [], failures }))});`,
  });
  return runScript('check-conformance.mjs', '--root', root);
};

const gap = { id: 'dml/001.apex', status: 'not-implemented', feature: 'upsert' };
const wrong = { id: 'dml/002.apex', status: 'fail', diff: ['debug #1: expected 1, got 2'] };
const LISTED = { 'dml/001.apex': 'not-implemented: upsert', 'dml/002.apex': 'fail' };

describe('check:conformance', () => {
  it('passes while every case answers as listed', () => {
    expect(check(LISTED, [gap, wrong]).status).toBe(0);
  });

  it.each<[string, object[], string]>([
    ['a case that is not listed', [gap, wrong, { id: 'dml/003.apex', status: 'unrecorded' }], 'dml/003.apex is "unrecorded", not in'],
    ['another Gap', [{ ...gap, feature: 'merge' }, wrong], 'dml/001.apex is "not-implemented: merge", listed'],
    ['a wrong answer that now crashes', [gap, { ...wrong, diff: ['crashed: boom'] }], 'dml/002.apex is "crashed", listed'],
    ['a listed case that passes', [gap], 'dml/002.apex now passes or is gone'],
  ])('fails on %s', (_, failures, message) => {
    const r = check(LISTED, failures);
    expect(r.stderr).toContain(message);
    expect(r.status).toBe(1);
  });
});
