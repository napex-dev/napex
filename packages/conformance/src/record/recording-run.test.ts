import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { OrgConnection } from '../scratch-orgs/connection.ts';
import { casesToRecord, checkCase, listCases, newCase, openScratchOrg, recordingRun, sampleCases, type Case, type RecordingEvent } from '@napex/conformance';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-run-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(join(dir, path, '..'), { recursive: true });
  writeFileSync(join(dir, path), text);
}

const read = (path: string) => readFileSync(join(dir, path), 'utf8');

interface Answers {
  debug?: string;
  prefix?: string;
  userFails?: boolean;
  id?: string;
}

function fakeScratchOrg({ debug = 'shown', prefix = 'a03', userFails = false, id = '00D000000000001EAA' }: Answers = {}) {
  const ran: string[] = [];
  const deploys: string[] = [];
  const settings: Record<string, string> = {
    Account: '<enableRelateContactToMultipleAccounts>false</enableRelateContactToMultipleAccounts>',
    EmailAdministration: '<enableEnhancedEmailEnabled>true</enableEnhancedEmailEnabled>',
    Product: '<enableQuantitySchedule>false</enableQuantitySchedule><enableRevenueSchedule>false</enableRevenueSchedule>',
    LeadConfig: '<shouldLeadConvertRequireValidation>true</shouldLeadConvertRequireValidation>',
    Name: '<enableMiddleName>false</enableMiddleName><enableNameSuffix>false</enableNameSuffix>',
  };
  const soap = (body: string): string => {
    const type = /<readMetadata><type>(\w+)Settings/.exec(body)?.[1];
    if (type) return `<records>${settings[type]}</records>`;
    if (body.startsWith('<deploy>')) {
      deploys.push(body);
      return '<id>0Af1</id>';
    }
    if (userFails && body.includes('TimeZoneSidKey')) return '<result><compiled>true</compiled><success>false</success></result>';
    if (body.startsWith('<checkDeployStatus>')) return '<result><done>true</done><status>Succeeded</status></result>';
    ran.push(body.replace(/<\/?\w+>/g, ''));
    return `<DebuggingInfo><debugLog>10:00:00.0 (1)|USER_DEBUG|[1]|DEBUG|${debug}\n</debugLog></DebuggingInfo><result><compiled>true</compiled><success>true</success></result>`;
  };
  const rest = (request: string): unknown => {
    if (request.includes('FROM Organization')) return { records: [{ Id: id, IsSandbox: true, TrialExpirationDate: '2027-01-18' }] };
    if (request.includes('/describe')) return { fields: [{ name: 'Id' }] };
    if (request === '/sobjects/') return { sobjects: [{ name: 'Sb_Formula__c', keyPrefix: prefix }] };
    if (request.includes('FROM Domain')) return { records: [{ Domain: 'other-org-1-dev-ed.scratch.my.site.com' }] };
    if (request.includes('runTestsSynchronous')) return { successes: [{ methodName: 'shows' }], failures: [] };
    if (request.includes('FROM ApexCodeCoverage')) return { records: [] };
    return { records: [] };
  };
  const connection: OrgConnection = {
    targetOrg: 'fake',
    apiVersion: '68.0',
    rest: async (path) => rest(decodeURIComponent(path)),
    soap: async (_api, body) => soap(body),
    async send(method, path) {
      if (path === '/chatter/users/me') return { status: 200, body: { id: '005000000000001AAA', name: 'Sb User' } };
      if (method === 'POST') return { status: 201, body: { id: '001000000000001AAA' } };
      if (method === 'DELETE') return { status: 204, body: null };
      return { status: 200, body: { apiName: 'Account', site: 'https://other-org-1-dev-ed.scratch.my.salesforce.com', prefix, padding: 'x'.repeat(1300) } };
    },
  };
  return { ran, deploys, open: () => openScratchOrg('fake', async () => connection) };
}

async function run(cases: Case[], compare = false, answers?: Answers) {
  const org = fakeScratchOrg(answers);
  const events: RecordingEvent[] = [];
  const summary = await recordingRun({ cases, compare, targetOrg: 'fake', open: org.open, lock: { dir: join(dir, 'locks') } }, (e) => events.push(e));
  return { ...summary, events, ran: org.ran };
}

const statuses = (results: { id: string; status: string }[]) => results.map((r) => `${r.id} ${r.status}`);

const AREAS = ['compile', 'coverage', 'plain', 'tests', 'uiapi'];

function oneCaseOfEveryKind(): Case[] {
  for (const area of AREAS) {
    mkdirSync(join(dir, area), { recursive: true });
    newCase(dir, area, 'a-stub');
  }
  return listCases(undefined, dir);
}

describe('every kind of case', () => {
  it('is found where it is stubbed, unrecorded until a run writes it', () => {
    const cases = oneCaseOfEveryKind();
    expect(cases.map((c) => c.id)).toEqual(['compile/001-a-stub.compile.cls', 'coverage/Tst_AStub.cls', 'plain/001-a-stub.apex', 'tests/Tst_AStub.cls', 'uiapi/001-a-stub.uiapi.json']);
    expect(cases.map((c) => checkCase(c).status)).toEqual(cases.map(() => 'unrecorded'));
  });

  it('is written, read back and compared equal', async () => {
    const cases = oneCaseOfEveryKind();
    const recorded = await run(cases);
    expect(statuses(recorded.results)).toEqual(cases.map((c) => `${c.id} recorded`));
    expect(cases.map((c) => checkCase(c).status)).not.toContain('unrecorded');
    expect(existsSync(join(dir, 'coverage/Tst_AStub.coverage.json'))).toBe(true);
    expect(statuses((await run(cases, true)).results)).toEqual(cases.map((c) => `${c.id} same`));
  });

  it('keeps its format and the terms of the reference org, whichever org records it', async () => {
    const cases = oneCaseOfEveryKind();
    await run(cases, false, { prefix: 'a0D', debug: 'a0D at other-org-1-dev-ed' });
    expect(read('uiapi/001-a-stub.expected.json')).toContain('"records": {"account":"001000000000001AAA"}');
    expect(read('uiapi/001-a-stub.expected.json')).toContain('"prefix": "a03"');
    expect(read('uiapi/001-a-stub.expected.json')).toContain('https://demo-app-0000-dev-ed.scratch.my.salesforce.com');
    expect(read('compile/001-a-stub.expected.json')).toBe('{"apiVersion":"68.0","classes":[]}\n');
    expect(read('plain/001-a-stub.expected.json')).toContain('"message": "a03 at demo-app-0000-dev-ed"');
  });
});

describe('a recording run', () => {
  const script = () => {
    write('dml/001-x.apex', 'insert new Account();');
    return casesToRecord([], false, dir);
  };

  it('reports its org, each case and each result as data', async () => {
    const { events, results, unrecorded, ran } = await run(script());
    expect(events.map((e) => e.event)).toEqual(['orgs', 'turn', 'result', 'done']);
    expect(results).toMatchObject([{ id: 'dml/001-x.apex', status: 'recorded', local: { status: 'fail' }, shown: { debug: [{ message: 'shown' }] } }]);
    expect(unrecorded).toEqual([]);
    expect(ran).toEqual([expect.stringContaining('TimeZoneSidKey'), 'insert new Account();', expect.stringContaining('delete')]);
  });

  it('spreads a long run over the free orgs of the pool, leaves one free, and records each case once', async () => {
    for (let i = 10; i < 50; i++) write(`dml/0${i}-x.apex`, 'insert new Account();');
    const orgs = new Map(['a', 'b', 'c'].map((alias) => [alias, fakeScratchOrg({ id: `00D00000000000${alias}EAA` })]));
    const events: RecordingEvent[] = [];
    const { results } = await recordingRun({ cases: casesToRecord([], false, dir), compare: false, pool: [...orgs.keys()], open: (alias) => orgs.get(alias)!.open(), lock: { dir: join(dir, 'locks') } }, (e) => events.push(e));
    expect(events.filter((e) => e.event === 'turn')).toHaveLength(2);
    expect(results.map((r) => r.status)).toEqual(Array(40).fill('recorded'));
    expect([...orgs.values()].map((o) => o.ran.filter((body) => body === 'insert new Account();').length).sort()).toEqual([0, 20, 20]);
  });

  it('starts in a clean org when a script reads records, since a stopped run leaves its own', async () => {
    write('a/001-x.apex', 'System.debug([SELECT COUNT() FROM Account]);');
    const { ran } = await run(casesToRecord([], false, dir));
    expect(ran.findIndex((body) => body.includes('delete ['))).toBeLessThan(ran.findIndex((body) => body.includes('COUNT()')));
  });

  it('puts a switched setting back although leaving the user at rest fails', async () => {
    write('a/001-x.apex', '// switch: enhancedEmail=false\nSystem.debug(1);\n');
    const org = fakeScratchOrg({ userFails: true });
    const done = recordingRun({ cases: casesToRecord([], false, dir), compare: false, targetOrg: 'fake', open: org.open, lock: { dir: join(dir, 'locks') } }, () => {});
    await expect(done).rejects.toThrow('could not set the running user');
    expect(org.deploys).toHaveLength(2);
  });

  it('asks for every compile case in one deploy', async () => {
    write('compile/001-x.compile.cls', 'public class Sb_X {}\n');
    write('compile/002-y.compile.cls', 'public class Sb_Y {}\n');
    const org = fakeScratchOrg();
    const { results } = await recordingRun({ cases: casesToRecord([], false, dir), compare: false, targetOrg: 'fake', open: org.open, lock: { dir: join(dir, 'locks') } }, () => {});
    expect(statuses(results)).toEqual(['compile/001-x.compile.cls recorded', 'compile/002-y.compile.cls recorded']);
    expect(org.deploys).toHaveLength(1);
  });

  it('refuses a filter that matches no case, and takes every filter', () => {
    write('a/001-x.apex', 'System.debug(1);\n');
    write('a/002-y.apex', 'System.debug(2);\n');
    expect(casesToRecord(['a/002', 'a/001'], false, dir).map((c) => c.id)).toEqual(['a/002-y.apex', 'a/001-x.apex']);
    expect(() => casesToRecord(['a/001', 'a/50l', 'nope'], false, dir)).toThrow('no case matches a/50l, nope');
  });

  it('runs as the user a case names, and leaves the org at rest', async () => {
    write('a/001-x.apex', 'System.debug(1);\n// user: da_DK\n');
    const { ran } = await run(casesToRecord([], false, dir));
    expect(ran.map((body) => /TimeZoneSidKey = &apos;([^&]+)&apos;/.exec(body)?.[1] ?? 'the case')).toEqual(['Europe/Paris', 'the case', 'America/Los_Angeles']);
  });

  it('leaves a case that meets the email limit to another org, its recording as it was', async () => {
    write('a/001-x.apex', 'System.debug(1);');
    const { results, unrecorded } = await run(casesToRecord([], false, dir), false, { debug: 'Email limit exceeded.' });
    expect(statuses(results)).toEqual(['a/001-x.apex other-org']);
    expect(unrecorded).toEqual(['a/001-x.apex']);
    expect(existsSync(join(dir, 'a/001-x.expected.json'))).toBe(false);
  });

  it('refuses to record a test that asserts a prefix this org gave to something else', async () => {
    write('a/Tst_X.cls', "@IsTest class Tst_X { static String id = 'a03xx0000000001AAA'; }");
    const { results } = await run(casesToRecord([], false, dir), false, { prefix: 'a0D' });
    expect(statuses(results)).toEqual(['a/Tst_X.cls other-org']);
  });

  it('names what differs when it compares, and writes nothing over the recording', async () => {
    const recorded = JSON.stringify({ apiVersion: '68.0', compiled: true, compileProblem: null, debug: [{ line: 1, level: 'DEBUG', message: '001000000000001AAA' }], exception: null });
    write('a/001-x.apex', 'System.debug(1);');
    write('a/001-x.expected.json', recorded);
    write('a/002-y.apex', 'System.debug(2);');
    const same = await run(casesToRecord(['001'], true, dir), true, { debug: '001000000000002AAA' });
    expect(statuses(same.results)).toEqual(['a/001-x.apex same']);
    const other = await run(casesToRecord([], true, dir), true, { debug: 'other' });
    expect(other.results).toMatchObject([
      { status: 'differs', diff: ['debug #1: expected [1] DEBUG "<Id 001 #1>", got [1] DEBUG "other"'] },
      { status: 'differs', diff: ['no recording'] },
    ]);
    expect(read('a/001-x.expected.json')).toBe(recorded);
    expect(existsSync(join(dir, 'a/002-y.expected.json'))).toBe(false);
  });
});

describe('sampleCases', () => {
  it('takes cases spread over every area, and only those a default org records', () => {
    for (let i = 0; i < 10; i++) write(`big/00${i}-x.apex`, '');
    write('small/001-x.apex', '');
    write('other/001-x.apex', '// variant: person-accounts\n');
    write('other/002-x.apex', '// switch: productSchedules\n');
    expect(sampleCases(listCases(undefined, dir), 3).map((c) => c.id)).toEqual(['big/000-x.apex', 'big/003-x.apex', 'big/006-x.apex', 'small/001-x.apex']);
  });
});
