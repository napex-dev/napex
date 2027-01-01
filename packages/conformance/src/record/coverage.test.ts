import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { OrgConnection } from '../scratch-orgs/connection.ts';
import { checkCase, compareCoverage, listCases, openScratchOrg, testKind, type ScratchOrg } from '@napex/conformance';

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'napex-coverage-'));
  mkdirSync(join(root, 'coverage', 'classes'), { recursive: true });
  writeFileSync(join(root, 'coverage', 'classes', 'Sb_Unit.cls'), 'public class Sb_Unit {\n    public static void run() {\n        Integer a = 1;\n    }\n}\n');
  writeFileSync(join(root, 'coverage', 'classes', 'Sb_Trg.trigger'), 'trigger Sb_Trg on Account (before insert) {\n}\n');
  writeFileSync(join(root, 'coverage', 'Tst_Unit.cls'), '// coverage\n@IsTest private class Tst_Unit {\n    @IsTest static void runs() { Sb_Unit.run(); }\n}\n');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const theCase = () => listCases('Tst_Unit', root)[0]!;
const coverageFile = () => join(root, 'coverage', 'Tst_Unit.coverage.json');

async function recordInto(org: ScratchOrg): Promise<void> {
  testKind.write(theCase(), await testKind.record(theCase(), org, async () => org));
}

async function orgWith(rows: { name: string; method: string; covered: number[]; uncovered: number[] }[]) {
  const requests: { path: string; body?: unknown }[] = [];
  const connection: OrgConnection = {
    targetOrg: 'fake',
    apiVersion: '68.0',
    async rest(path, body) {
      const request = decodeURIComponent(path);
      requests.push({ path: request, body });
      if (request.includes('FROM Organization')) return { records: [{ Id: '00D000000000001EAA', IsSandbox: true, TrialExpirationDate: '2027-01-18' }] };
      if (request.includes('FROM ApexCodeCoverage'))
        return { records: rows.map((r) => ({ ApexClassOrTrigger: { Name: r.name }, TestMethodName: r.method, Coverage: { coveredLines: r.covered, uncoveredLines: r.uncovered } })) };
      return { successes: [{ methodName: 'runs' }], failures: [] };
    },
    async send() {
      return { status: 204, body: null };
    },
    async soap() {
      return '';
    },
  };
  return { org: await openScratchOrg('fake', async () => connection), requests };
}

describe('recording coverage', () => {
  it('keeps the lines any method of the test class covered, per unit of the case', async () => {
    const { org, requests } = await orgWith([
      { name: 'Sb_Unit', method: 'a', covered: [3], uncovered: [7, 9] },
      { name: 'Sb_Unit', method: 'b', covered: [9], uncovered: [3, 7] },
      { name: 'Sb_Trg', method: 'a', covered: [], uncovered: [2] },
      { name: 'SomeoneElsesTrigger', method: 'a', covered: [1], uncovered: [] },
    ]);
    await recordInto(org);
    expect(JSON.parse(readFileSync(coverageFile(), 'utf8'))).toEqual({
      apiVersion: '68.0',
      units: [
        { name: 'Sb_Trg', kind: 'trigger', covered: [], uncovered: [2] },
        { name: 'Sb_Unit', kind: 'class', covered: [3, 9], uncovered: [7] },
      ],
    });
    expect(requests.find((r) => r.path.includes('runTestsSynchronous'))?.body).toMatchObject({ skipCodeCoverage: false });
  });

  it('asks a case without a coverage header for none', async () => {
    writeFileSync(join(root, 'coverage', 'Tst_Unit.cls'), '@IsTest private class Tst_Unit {}\n');
    const { org, requests } = await orgWith([]);
    await recordInto(org);
    expect(existsSync(coverageFile())).toBe(false);
    expect(requests.find((r) => r.path.includes('runTestsSynchronous'))?.body).toMatchObject({ skipCodeCoverage: true });
  });
});

describe('checking coverage', () => {
  const passing = { apiVersion: '68.0', compiled: true, compileProblem: null, methods: [{ name: 'runs', outcome: 'Pass', message: '', stackTrace: '' }] };
  beforeEach(() => writeFileSync(join(root, 'coverage', 'Tst_Unit.expected.json'), JSON.stringify(passing)));

  it("compares what the case's test class ran with what the org counted", () => {
    const record = (covered: number[], uncovered: number[]) => writeFileSync(coverageFile(), JSON.stringify({ apiVersion: '68.0', units: [{ name: 'Sb_Unit', kind: 'class', covered, uncovered }] }));
    record([2, 3], []);
    expect(checkCase(theCase()).status).toBe('pass');
    record([2], [3]);
    expect(checkCase(theCase())).toMatchObject({ status: 'fail', diff: ['Sb_Unit covered: expected 2, got 2,3', 'Sb_Unit uncovered: expected 3, got (none)'] });
  });

  it('is unrecorded without its coverage recording', () => {
    expect(checkCase(theCase()).status).toBe('unrecorded');
  });

  it('names the lines that differ', () => {
    const recorded = [{ name: 'Sb_Unit', kind: 'class' as const, covered: [3], uncovered: [7] }];
    expect(compareCoverage(recorded, recorded)).toEqual([]);
    expect(compareCoverage(recorded, [{ name: 'Sb_Unit', kind: 'class', covered: [3, 4], uncovered: [] }])).toEqual([
      'Sb_Unit covered: expected 3, got 3,4',
      'Sb_Unit uncovered: expected 7, got (none)',
    ]);
    expect(compareCoverage(recorded, [])).toEqual(['Sb_Unit: expected coverage, got none']);
    expect(compareCoverage([{ name: 'Sb_Color', kind: 'class', covered: [], uncovered: [] }], [])).toEqual([]);
    expect(compareCoverage([], [{ name: 'Sb_Unit', kind: 'class', covered: [3], uncovered: [] }])).toEqual(['Sb_Unit: recorded none, got covered 3']);
  });
});
