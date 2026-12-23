// The scratch org a recording runs in: opened only after the org is shown to be one, and what the recorder asks of it (docs/explanation/design/principles.md).

import { connectOrg, escapeXml, xmlElements, xmlText, type OrgConnection } from '@napex/org-reader';
import type { TestMethodResult } from '@napex/runtime';

/** A connection to an org that is a scratch org. Only openScratchOrg gives one, so nothing that needs it can run in another org. */
export interface ScratchOrg extends OrgConnection {
  readonly isScratchOrg: true;
}

/**
 * Connects to an org and refuses anything but a scratch org. Conformance scripts must never run in
 * production or a sandbox. A scratch org has IsSandbox = true and a trial
 * expiration date; sandboxes have no expiration date, production is not a sandbox.
 */
export async function openScratchOrg(targetOrg: string, connect: (targetOrg: string) => Promise<OrgConnection> = connectOrg): Promise<ScratchOrg> {
  const connection = await connect(targetOrg);
  const soql = 'SELECT IsSandbox, TrialExpirationDate FROM Organization';
  const res = (await connection.rest(`/query?q=${encodeURIComponent(soql)}`)) as { records?: { IsSandbox?: boolean; TrialExpirationDate?: string | null }[] };
  const org = res.records?.[0];
  if (!org) throw new Error(`could not read Organization from ${targetOrg}`);
  if (org.IsSandbox !== true || !org.TrialExpirationDate) {
    throw new Error(`refusing to record: ${targetOrg} is not a scratch org`);
  }
  return { ...connection, isScratchOrg: true };
}

/** What an anonymous Apex run ended in; the texts are empty where the org gives none. */
export interface AnonymousRun {
  compiled: boolean;
  success: boolean;
  compileProblem: string;
  exceptionMessage: string;
  exceptionStackTrace: string;
  log: string;
}

/** Runs anonymous Apex with the log level `sf apex run` asks for: the recordings hold the debug log of that level. */
export async function runAnonymousIn(org: ScratchOrg, source: string): Promise<AnonymousRun> {
  const response = await org.soap(
    'apex',
    `<executeAnonymous><apexcode>${escapeXml(source)}</apexcode></executeAnonymous>`,
    '<DebuggingHeader><debugLevel>DEBUGONLY</debugLevel></DebuggingHeader>',
  );
  const result = xmlElements(response, 'result')[0];
  if (result === undefined) throw new Error('the org returned no result for the anonymous Apex run');
  return {
    compiled: xmlText(result, 'compiled') === 'true',
    success: xmlText(result, 'success') === 'true',
    compileProblem: xmlText(result, 'compileProblem') ?? '',
    exceptionMessage: xmlText(result, 'exceptionMessage') ?? '',
    exceptionStackTrace: xmlText(result, 'exceptionStackTrace') ?? '',
    log: xmlText(response, 'debugLog') ?? '',
  };
}

interface SyncTestMethod {
  methodName: string;
  message?: string | null;
  stackTrace?: string | null;
}

/** Runs one test class and waits for it: the outcome of each method, with empty texts for one that passed. */
export async function runTestClassIn(org: ScratchOrg, className: string, coverage = false): Promise<TestMethodResult[]> {
  const res = (await org.rest('/tooling/runTestsSynchronous', {
    tests: [{ className }],
    testLevel: 'RunSpecifiedTests',
    skipCodeCoverage: !coverage,
  })) as { successes?: SyncTestMethod[]; failures?: SyncTestMethod[] };
  if (!Array.isArray(res.successes) || !Array.isArray(res.failures)) throw new Error(`the org returned no test results for ${className}`);
  const resultsOf = (methods: SyncTestMethod[], outcome: 'Pass' | 'Fail') =>
    methods.map((m) => ({ name: m.methodName, outcome, message: m.message ?? '', stackTrace: m.stackTrace ?? '' }));
  return [...resultsOf(res.successes, 'Pass'), ...resultsOf(res.failures, 'Fail')];
}
