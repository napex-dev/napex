import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { OrgConnection } from '../scratch-orgs/connection.ts';
import { deployClasses, inPoolTurn, openScratchOrg, orgIoOf, recordCase, recordTestCase, type Case, type ScratchOrg } from '@napex/conformance';
import { zipOf } from '../scratch-orgs/zip.ts';
import { writesNothing } from './writes-nothing.ts';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-recorder-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const SCRATCH = { Id: '00D000000000001EAA', IsSandbox: true, TrialExpirationDate: '2027-01-18' };

function fakeOrg(answer: (request: string, body?: unknown) => unknown = () => undefined, organization: object = SCRATCH) {
  const soapBodies: string[] = [];
  const connection: OrgConnection = {
    targetOrg: 'fake',
    apiVersion: '68.0',
    async rest(path, body) {
      const request = decodeURIComponent(path);
      return request.includes('FROM Organization') ? { records: [organization] } : answer(request, body);
    },
    async send() {
      return { status: 204, body: null };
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

  it('opens a scratch org, known by its Id whatever the alias', async () => {
    expect(await fakeOrg().open()).toMatchObject({ isScratchOrg: true, orgId: SCRATCH.Id });
  });
});

describe('inPoolTurn with one org', () => {
  const orgWith = (Id: string) => fakeOrg(undefined, { ...SCRATCH, Id }).open();

  async function secondRunBeside(first: string, second: string): Promise<string[]> {
    const events: string[] = [];
    let finish!: () => void;
    const held = inPoolTurn([await orgWith(first)], () => new Promise<void>((done) => (finish = done)).then(() => events.push('first ends')), { dir });
    const next = inPoolTurn([await orgWith(second)], () => events.push('second runs'), { dir, pollMs: 5, onWait: () => events.push('second waits') });
    await delay(50);
    finish();
    await Promise.all([held, next]);
    return events;
  }

  it('makes a second run in the same org wait for the first', async () => {
    expect(await secondRunBeside('00D000000000001EAA', '00D000000000001EAA')).toEqual(['second waits', 'first ends', 'second runs']);
  });

  it('lets a run in another org go on beside it', async () => {
    expect(await secondRunBeside('00D000000000001EAA', '00D000000000002EAA')).toEqual(['second runs', 'first ends']);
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

  it('reads every page of what the org holds, and deploys only what it lacks', async () => {
    for (const name of ['B', 'C']) writeFileSync(join(dir, `${name}.cls`), 'class A {}');
    const page = (records: object[], nextRecordsUrl?: string) => ({ records, nextRecordsUrl });
    const { open, soapBodies } = fakeOrg((request) => {
      if (request.includes('FROM ApexClass')) return page([deployed], '/services/data/v68.0/tooling/query/01g-1');
      if (request === '/tooling/query/01g-1') return page([{ ...deployed, Name: 'B' }]);
      return request.includes('<deploy>') ? '<id>0Af1</id>' : '<result><done>true</done><status>Succeeded</status></result>';
    });
    await deployClasses(dir, await open());
    const zip = Buffer.from(/<ZipFile>(.*)<\/ZipFile>/.exec(soapBodies[0]!)![1]!, 'base64').toString('latin1');
    expect(['A', 'B', 'C'].filter((name) => zip.includes(`classes/${name}.cls`))).toEqual(['C']);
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
    expect(soapBodies).toEqual(['<executeAnonymous><apexcode>System.debug(&apos;&lt;a&gt;&apos;);</apexcode></executeAnonymous>']);
  });

  it('cleans the org after a script that commits records', async () => {
    writeFileSync(join(dir, 'x.apex'), 'insert new Account();');
    const { open, soapBodies } = fakeOrg(() => envelope('', '<compiled>true</compiled><success>true</success>'));
    await recordCase(caseAt('dml/001', 'x.apex'), await open());
    expect(soapBodies).toHaveLength(2);
    expect(soapBodies[1]).toContain('delete');
  });

  it.each([
    ['only computes', 'System.debug(1);', true],
    ['only reads', 'System.debug([SELECT Id FROM Account]);', true],
    ['writes', 'insert new Account();', false],
    ['writes in two transactions', 'System.debug(1);\n// next transaction\nSystem.debug(2);', false],
    ['calls a class of its suite', 'helper.run();', false],
  ])('knows that a script %s', (_name, script, quiet) => {
    mkdirSync(join(dir, 'classes'));
    writeFileSync(join(dir, 'classes', 'Helper.cls'), '');
    expect(writesNothing({ classesDir: join(dir, 'classes') }, script)).toBe(quiet);
  });

  it('records nothing in an org that has no debug log left today, where a script runs and shows no line', async () => {
    writeFileSync(join(dir, 'x.apex'), 'System.debug(1);');
    const { open } = fakeOrg(() => envelope('This org has reached its daily usage limit of apex log headers.', '<compiled>true</compiled><success>true</success>'));
    await expect(recordCase(caseAt('dml/001', 'x.apex'), await open())).rejects.toThrow('dml/001 got no debug log: the org has reached its daily limit of them');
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
    if (process.platform === 'win32') execFileSync(join(process.env.SystemRoot!, 'System32', 'tar.exe'), ['-xf', file, '-C', out]);
    else execFileSync('unzip', ['-q', file, '-d', out]);
    expect(readFileSync(join(out, 'package.xml'), 'utf8')).toBe('<Package/>');
    expect(readFileSync(join(out, 'classes/A.cls'), 'utf8')).toBe('class A {} // é\n');
    if (process.platform !== 'win32') expect(execFileSync('unzip', ['-t', file], { encoding: 'utf8' })).toContain('No errors detected');
  });
});
