import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CASES_DIR, newCase, nextNumber, numberingProblems } from '@napex/conformance';

const REPO_ROOT = join(CASES_DIR, '..', '..', '..');

function casesWith(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'sb-cases-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(root, 'cases', path.split('/')[0]!), { recursive: true });
    writeFileSync(join(root, 'cases', path), text);
  }
  writeFileSync(join(root, 'known-gaps.json'), '[]');
  return join(root, 'cases');
}

describe('the numbers of the conformance cases', () => {
  it('are unique in each area, and every reference to a case names one that exists', () => {
    expect(numberingProblems(CASES_DIR, REPO_ROOT)).toEqual([]);
  });

  it('name both files of a clash', () => {
    const cases = casesWith({ 'dml/001-one.apex': '', 'dml/001-two.apex': '', 'dml/002-three.apex': '' });
    expect(numberingProblems(cases, join(cases, '..'))).toEqual([expect.stringContaining('dml/001-one.apex and dml/001-two.apex')]);
  });

  it('give the next free number, and write the stub of a new case', () => {
    const cases = casesWith({ 'dml/001-one.apex': '', 'dml/007-seven.apex': '' });
    expect(nextNumber(cases, 'dml')).toBe('008');
    expect(newCase(cases, 'dml', 'a-new-case')).toBe('dml/008-a-new-case.apex');
    expect(nextNumber(cases, 'dml')).toBe('009');
    expect(() => newCase(cases, 'nowhere', 'x')).toThrow(/no area "nowhere"/);
  });
});
