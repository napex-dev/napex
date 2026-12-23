import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { OrgConnection } from '@napex/org-reader';
import { deployClasses, openScratchOrg, orgIoOf, recordCase, recordTestCase, type Case, type ScratchOrg } from '@napex/conformance';
import { zipOf } from '../src/zip.ts';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-recorder-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const SCRATCH = { IsSandbox: true, TrialExpirationDate: '2027-01-18' };

/** An org that answers by the request's text, and keeps the SOAP bodies it was sent. */
function fakeOrg(answer: (request: string, body?: unknown) => unknown = () => undefined, organization: object = SCRATCH) {
  const soapBodies: string[] = [];
  const connection: OrgConnection = {
    targetOrg: 'fake',
    apiVersion: '68.0',
    async rest(path, body) {
      const request = decodeURIComponent(path);
      return request.includes('FROM Organization') ? { records: [organization] } : answer(request, body);
    },
    async soap(_api, body, header) {
      soapBodies.push(body);
      return answer(`${header ?? ''}${body}`) as string;
    },
  };
  return { open: (): Promise<ScratchOrg> => openScratchOrg('fake', async () => connection), soapBodies };
}

const caseAt = (id: string, file: string): Case => ({ id, path: join(dir, file), expectedPath: join(dir, 'expected.json'), kind: file.endsWith('.cls') ? 'test' : 'script' }) as Case;

describe('openScratchOrg', () => {
  it.each([
    ['production', { IsSandbox: false, TrialExpirationDate: null }],
    ['a trial org', { IsSandbox: false, TrialExpirationDate: '2027-01-18' }],
    ['a sandbox', { IsSandbox: true, TrialExpirationDate: null }],
    ['an org that does not say', {}],
  ])('refuses %s', async (_name, organization) => {
    await expect(fakeOrg(undefined, organization).open()).rejects.toThrow('refusing to record: fake is not a scratch org');
  });

  it('opens a scratch org', async () => {
    expect((await fakeOrg().open()).isScratchOrg).toBe(true);
  });
});

describe('deployClasses', () => {
  const deployed = { Name: 'A', Body: 'class A {}', ApiVersion: 68, Status: 'Active', IsValid: true };
  const org = (records: object[], status = '<done>true</done><status>Succeeded</status>') =>
    fakeOrg((request) => (request.includes('FROM ApexClass') ? { records } : request.includes('<deploy>') ? '<id>0Af1</id>' : `<result>${status}</result>`));

  beforeEach(() => writeFileSync(join(dir, 'A.cls'), 'class A {}\n'));

  it('does not deploy what the org already holds', async () => {
    const { open, soapBodies } = org([deployed]);
    expect(await deployClasses(dir, await open())).toBe('unchanged');
    expect(soapBodies).toEqual([]);
  });

  it.each([
    ['is missing', []],
    ['has another body', [{ ...deployed, Body: 'class A { }' }]],
    ['has another first line', [{ ...deployed, Body: '\nclass A {}' }]],
    ['has another apiVersion', [{ ...deployed, ApiVersion: 60 }]],
    ['is not compiled', [{ ...deployed, IsValid: false }]],
  ])('deploys when a class %s', async (_name, records) => {
    const { open, soapBodies } = org(records);
    expect(await deployClasses(dir, await open())).toBe('deployed');
    expect(soapBodies[0]).toContain('<rollbackOnError>true</rollbackOnError>');
  });

  it('names what did not compile', async () => {
    const failure = '<details><componentFailures><fileName>classes/A.cls</fileName><lineNumber>3</lineNumber><problem>Missing &apos;;&apos;</problem></componentFailures></details>';
    const { open } = org([], `${failure}<done>true</done><status>Failed</status>`);
    await expect(deployClasses(dir, await open())).rejects.toThrow(`deploy of ${dir} failed: classes/A.cls:3 Missing ';'`);
  });
});

describe('orgIoOf', () => {
  it('reads the settings from the describe and the Settings metadata', async () => {
    const { open } = fakeOrg((request) => {
      if (request.includes('/describe')) return { fields: [{ name: 'Id' }, { name: 'CurrencyIsoCode' }] };
      if (request.includes('ProductSettings')) return '<records xsi:type="ProductSettings"><enableQuantitySchedule>false</enableQuantitySchedule><enableRevenueSchedule>false</enableRevenueSchedule></records>';
      if (request.includes('EmailAdministrationSettings')) return '<records xsi:type="EmailAdministrationSettings"><enableEnhancedEmailEnabled>true</enableEnhancedEmailEnabled></records>';
      return '<result/>';
    });
    const settings = await orgIoOf(await open()).readSettings('fake');
    expect(settings).toMatchObject({ personAccounts: false, multiCurrency: true, productSchedules: false, enhancedEmail: true });
    expect(settings.contactsToMultipleAccounts).toBeUndefined();
  });
});

describe('recording', () => {
  const envelope = (log: string, result: string) => `<DebuggingInfo><debugLog>${log}</debugLog></DebuggingInfo><result>${result}</result>`;

  it('keeps the debug lines and the uncaught exception', async () => {
    writeFileSync(join(dir, 'x.apex'), "System.debug('<a>');");
    const { open, soapBodies } = fakeOrg(() =>
      envelope(
        '10:00:00.0 (1)|USER_DEBUG|[1]|DEBUG|a&amp;#124;b\nc &amp;lt;\n10:00:00.0 (2)|FATAL_ERROR|x\n',
        '<compileProblem xsi:nil="true"/><compiled>true</compiled><exceptionMessage>System.DmlException: a: b</exceptionMessage><exceptionStackTrace>AnonymousBlock: line 7, column 1</exceptionStackTrace><success>false</success>',
      ),
    );
    const recording = await recordCase(caseAt('dml/001', 'x.apex'), await open());
    expect(recording).toEqual({
      apiVersion: '68.0',
      compiled: true,
      compileProblem: null,
      debug: [{ line: 1, level: 'DEBUG', message: 'a|b\nc &lt;' }],
      exception: { type: 'System.DmlException', message: 'a: b', line: 7 },
    });
    expect(JSON.parse(readFileSync(join(dir, 'expected.json'), 'utf8'))).toEqual(recording);
    // It threw, so it committed nothing: no clean-up run.
    expect(soapBodies).toEqual(['<executeAnonymous><apexcode>System.debug(&apos;&lt;a&gt;&apos;);</apexcode></executeAnonymous>']);
  });

  it('cleans the org after a script that commits records', async () => {
    writeFileSync(join(dir, 'x.apex'), 'insert new Account();');
    const { open, soapBodies } = fakeOrg(() => envelope('', '<compiled>true</compiled><success>true</success>'));
    await recordCase(caseAt('dml/001', 'x.apex'), await open());
    expect(soapBodies).toHaveLength(2);
    expect(soapBodies[1]).toContain('delete');
  });

  it('records a compile error', async () => {
    writeFileSync(join(dir, 'x.apex'), 'x');
    const { open } = fakeOrg(() => envelope('', '<compileProblem>Unexpected token &apos;x&apos;.</compileProblem><compiled>false</compiled><success>false</success>'));
    expect(await recordCase(caseAt('dml/001', 'x.apex'), await open())).toMatchObject({ compiled: false, compileProblem: "Unexpected token 'x'.", exception: null, debug: [] });
  });

  it('records the methods of a test class by name', async () => {
    const { open } = fakeOrg((_request, body) => {
      expect(body).toMatchObject({ tests: [{ className: 'Tst_X' }] });
      return { successes: [{ methodName: 'b', message: null }], failures: [{ methodName: 'a', message: 'System.AssertException: no', stackTrace: 'Class.Tst_X.a: line 2, column 1' }] };
    });
    expect((await recordTestCase(caseAt('tests/Tst_X', 'Tst_X.cls'), await open())).methods).toEqual([
      { name: 'a', outcome: 'Fail', message: 'System.AssertException: no', stackTrace: 'Class.Tst_X.a: line 2, column 1' },
      { name: 'b', outcome: 'Pass', message: '', stackTrace: '' },
    ]);
  });
});

describe('zipOf', () => {
  it('writes a zip that unzip reads', () => {
    const file = join(dir, 'x.zip');
    writeFileSync(file, zipOf(new Map([['package.xml', '<Package/>'], ['classes/A.cls', 'class A {} // é\n']])));
    const out = join(dir, 'out');
    mkdirSync(out);
    // Windows has no `unzip`, and its own tar reads zips. It is named by its path: Git's GNU tar, which does not, may come first on PATH.
    if (process.platform === 'win32') execFileSync(join(process.env.SystemRoot!, 'System32', 'tar.exe'), ['-xf', file, '-C', out]);
    else execFileSync('unzip', ['-q', file, '-d', out]);
    expect(readFileSync(join(out, 'package.xml'), 'utf8')).toBe('<Package/>');
    expect(readFileSync(join(out, 'classes/A.cls'), 'utf8')).toBe('class A {} // é\n');
    // tar has no test of an archive: there the reading above is the check.
    if (process.platform !== 'win32') expect(execFileSync('unzip', ['-t', file], { encoding: 'utf8' })).toContain('No errors detected');
  });
});
