// What a run knows about callouts: the mock, the callouts made, and the DML or savepoint that blocks the next; shared by http, database and async (cases tests/Tst_Http).
import { ApexException, NotImplementedError, type SourceLoc, type Value } from '@napex/apex-model';
import type { OrgRun, Refusal } from './run-state.ts';

function refusedCallout(refusal: Refusal): ApexException {
  if (refusal === 'batch') return Object.assign(new ApexException('System.LimitException', 'Too many callouts: 1'), { uncatchable: true });
  if (refusal === 'undeclared') return new ApexException('System.CalloutException', 'Callout not allowed from this future method. Please enable callout by annotating the future method. eg: @Future(callout=true)');
  return new ApexException('System.CalloutException', 'Callout from scheduled Apex not supported.');
}

export const MAX_CALLOUTS = 100;

export const calloutsMade = ({ callouts }: OrgRun): number => callouts.counts.at(-1)!;

const workPending = ({ callouts }: OrgRun): boolean => callouts.pendingDml || callouts.savepoint;

function count(run: OrgRun): void {
  const { counts } = run.callouts;
  counts[counts.length - 1]!++;
}

function countWithinLimit(run: OrgRun, loc: SourceLoc): void {
  if (calloutsMade(run) >= MAX_CALLOUTS) throw new NotImplementedError('more than 100 callouts in a transaction', loc);
  count(run);
}

export function callOut(run: OrgRun, loc: SourceLoc): void {
  const { refusal, pendingDml, savepoint } = run.callouts;
  if (refusal) {
    if (workPending(run)) throw new NotImplementedError('a callout after DML or a savepoint in a job that may not call out', loc);
    throw refusedCallout(refusal);
  }
  if (pendingDml) throw new ApexException('System.CalloutException', 'You have uncommitted work pending. Please commit or rollback before calling out');
  if (savepoint) throw new ApexException('System.CalloutException', 'All active Savepoints must be released before making callouts.');
  countWithinLimit(run, loc);
}

export function callOutWithoutRequest(run: OrgRun, loc: SourceLoc): void {
  if (workPending(run)) throw new NotImplementedError('Http.send(null) after DML', loc);
  countWithinLimit(run, loc);
}

export function callOutToWebService(run: OrgRun, loc: SourceLoc): void {
  if (workPending(run)) throw new NotImplementedError('a web service callout after DML or a savepoint', loc);
  if (run.callouts.refusal) throw new NotImplementedError('a web service callout in a job that may not call out', loc);
  count(run);
}

export const setCalloutMock = ({ callouts }: OrgRun, mock: Value): void => void (callouts.mock = mock);
export const setWebServiceCalloutMock = ({ callouts }: OrgRun, mock: Value): void => void (callouts.webServiceMock = mock);

interface Calling {
  readonly test: boolean;
  readonly live: boolean;
}

export function refuseTestWithoutMock({ callouts }: OrgRun, test: boolean, hasRequest: boolean, loc: SourceLoc): void {
  if (!test || callouts.mock !== undefined) return;
  if (!hasRequest) throw new NotImplementedError('Http.send(null) in a test without a mock', loc);
  throw new ApexException('System.TypeException', 'Methods defined as TestMethod do not support Web service callouts');
}

export function answeringMock({ callouts }: OrgRun, { test, live }: Calling, endpoint: string | null, loc: SourceLoc): NonNullable<Value> {
  if (!test) {
    if (endpoint === null) throw new ApexException('System.CalloutException', 'Endpoint can not be null');
    callouts.mock ??= callouts.liveMock?.();
    if (callouts.mock === undefined) {
      throw new NotImplementedError(live ? 'a callout: a component preview never sends one, so name an HttpCalloutMock class of the project to answer it (--callout-mock <Class>), or mock the Apex method that makes it' : 'a callout outside a test', loc);
    }
  }
  if (!callouts.mock) throw new NotImplementedError('a callout after Test.setMock(HttpCalloutMock.class, null)', loc);
  return callouts.mock;
}

export function answeringWebServiceMock({ callouts }: OrgRun, loc: SourceLoc): NonNullable<Value> {
  if (callouts.webServiceMock === undefined) {
    const refused = new ApexException('System.TypeException', 'Methods defined as TestMethod do not support Web service callouts');
    refused.bareInTestResult = true;
    throw refused;
  }
  if (callouts.webServiceMock === null) throw new NotImplementedError('a web service callout after Test.setMock(WebServiceMock.class, null)', loc);
  return callouts.webServiceMock;
}

export const markDml = ({ callouts }: OrgRun): void => void (callouts.pendingDml = true);
export const markSavepoint = ({ callouts }: OrgRun): void => void (callouts.savepoint = true);

export function inJobCallouts<T>({ callouts: s }: OrgRun, run: () => T, refusal: Refusal | null = null): T {
  const saved = { counts: s.counts, pendingDml: s.pendingDml, savepoint: s.savepoint, refusal: s.refusal };
  s.refusal = refusal;
  s.counts = [0];
  s.pendingDml = false;
  s.savepoint = false;
  try {
    return run();
  } finally {
    Object.assign(s, saved);
  }
}

export function startTestCallouts(run: OrgRun): void {
  const s = run.callouts;
  s.counts.push(0);
  s.pendingDml = false;
  s.savepoint = false;
}

export function stopTestCallouts(run: OrgRun): void {
  const s = run.callouts;
  if (s.counts.length > 1) s.counts.pop();
  s.pendingDml = false;
  s.savepoint = false;
}
