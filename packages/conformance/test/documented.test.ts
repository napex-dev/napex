import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CASES_DIR, checkCase, documentedProblems, dropDocumented, listCases } from '@napex/conformance';

const outcome = (message: string) => ({ apiVersion: '68.0', compiled: true, compileProblem: null, debug: [{ line: 1, level: 'DEBUG', message }], exception: null });
const source = { guide: 'Apex Reference Guide', version: '68.0', page: 1, quote: 'Returns the sum.' };

function caseWith(files: Record<string, object>): { root: string; check: () => ReturnType<typeof checkCase> } {
  const root = mkdtempSync(join(tmpdir(), 'sb-documented-'));
  mkdirSync(join(root, 'core'));
  writeFileSync(join(root, 'core', '001-sum.apex'), 'System.debug(1 + 1);\n');
  for (const [name, value] of Object.entries(files)) writeFileSync(join(root, 'core', name), JSON.stringify(value));
  return { root, check: () => checkCase(listCases('001-sum', root)[0]!) };
}

describe('a documented outcome', () => {
  it('names its source, has a script and stands beside no recording, in every case', () => {
    expect(documentedProblems(CASES_DIR)).toEqual([]);
  });

  it('is what an unrecorded case is checked against, and the check says so', () => {
    expect(caseWith({ '001-sum.documented.json': { ...outcome('2'), source } }).check()).toMatchObject({ status: 'pass', documented: true });
    expect(caseWith({ '001-sum.documented.json': { ...outcome('3'), source } }).check()).toMatchObject({ status: 'fail', documented: true });
    expect(caseWith({}).check().status).toBe('unrecorded');
  });

  it('gives way to a recording', () => {
    const { root, check } = caseWith({ '001-sum.documented.json': { ...outcome('3'), source }, '001-sum.expected.json': outcome('2') });
    const checked = check();
    expect(checked.status).toBe('pass');
    expect(checked.documented).toBeUndefined();
    expect(documentedProblems(root)).toEqual([expect.stringContaining('stands beside a recording')]);
    dropDocumented(listCases('001-sum', root)[0]!);
    expect(existsSync(join(root, 'core', '001-sum.documented.json'))).toBe(false);
  });

  it('never takes the recording itself for one, whatever the file is called', () => {
    const { root } = caseWith({ 'other.json': outcome('2') });
    const expectedPath = join(root, 'core', 'other.json');
    dropDocumented({ expectedPath });
    expect(existsSync(expectedPath)).toBe(true);
  });

  it('is refused without its page', () => {
    const { root } = caseWith({ '001-sum.documented.json': { ...outcome('2'), source: { ...source, page: undefined } } });
    expect(documentedProblems(root)).toEqual([expect.stringContaining('must name its source')]);
  });
});
