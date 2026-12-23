// What the preview asks of the live org: the same questions as LiveOrg, answered later, so Apex that does not end holds nothing up, and each call as the user its page chose.

import type { ApexCall, CallReport, CompileCheck, JobReport, LiveOrg, PreviewUser, UiCall, UserChoice, UserChoices } from '@napex/project';

/** A request that has run long enough to be shown, with a button that stops it. */
export interface RunningApex {
  run: number;
  /** `Class.method`, or what else is running. */
  what: string;
  since: number;
}

export interface OrgEvents {
  /** A request is taking long; undefined when it has ended. */
  running(running: RunningApex | undefined): void;
  /** The org had to be ended and started again, so the data is the seed's. */
  lost(message: string): void;
  /** Jobs that ran because the next call was another user's, or answered its callouts another way. */
  jobs(reports: JobReport[]): void;
}

/** Who a call runs as and what answers its callouts. Both belong to the page that calls, not to the server. */
export interface Caller {
  user?: UserChoice;
  calloutMock?: string;
}

export type ChosenUser = { user: PreviewUser } | { refused: string };

export interface PreviewOrg {
  listen(events: OrgEvents): void;
  call(call: ApexCall, as?: Caller): Promise<CallReport>;
  uiCall(request: UiCall, as?: Caller): Promise<CallReport>;
  runJobs(): Promise<JobReport[]>;
  reload(): Promise<void>;
  reset(): Promise<void>;
  records(sobject: string, search?: string, limit?: number): Promise<{ id: string; name: string }[]>;
  objectOf(id: string): Promise<string | undefined>;
  check(className: string): Promise<CompileCheck | undefined>;
  /** Who a page with this choice calls as, or why it cannot. */
  userFor(as: Caller): Promise<ChosenUser>;
  userChoices(): Promise<UserChoices>;
  calloutMocks(): Promise<string[]>;
  /** Whether jobs waited for `runJobs` when the org last answered. */
  readonly pendingJobs: boolean;
  /** The request that is taking long now. */
  readonly running: RunningApex | undefined;
  /** Stops the request with this number, if it still runs: it is rolled back, and earlier data stays. */
  stop(run: number, why?: string): void;
  close(): Promise<void>;
}

export type OrgMethod = 'call' | 'uiCall' | 'runJobs' | 'reload' | 'reset' | 'records' | 'objectOf' | 'check' | 'userFor' | 'userChoices' | 'calloutMocks';

const NOBODY = JSON.stringify([null, null]);

/**
 * Asks a live org, which has one user and one callout mock at a time: each request that names a caller sets both
 * first. Jobs still queued run before that, as the user whose call queued them.
 */
export function asker(org: LiveOrg): (method: OrgMethod, args: unknown[], as?: Caller) => { result: unknown; jobs: JobReport[] } {
  let applied: string | undefined = NOBODY;

  /** Why the caller cannot be taken on. */
  const become = (as: Caller, jobs: JobReport[]): string | undefined => {
    const key = JSON.stringify([as.user ?? null, as.calloutMock ?? null]);
    if (key === applied) return undefined;
    if (org.pendingJobs) jobs.push(...org.runJobs());
    applied = undefined;
    const user = org.setUser(as.user);
    if ('refused' in user) return user.refused;
    const mock = org.setCalloutMock(as.calloutMock);
    if (mock) return mock.refused;
    applied = key;
    return undefined;
  };

  return (method, args, as) => {
    const jobs: JobReport[] = [];
    const refused = as ? become(as, jobs) : undefined;
    if (method === 'userFor') return { result: refused === undefined ? { user: org.currentUser() } : { refused }, jobs };
    if (refused !== undefined && (method === 'call' || method === 'uiCall')) return { result: { outcome: { kind: 'problem', message: refused }, debug: [], warnings: [], ms: 0 } satisfies CallReport, jobs };
    return { result: (org[method] as (...given: unknown[]) => unknown)(...args), jobs };
  };
}

/** An org on this thread, for a host whose Apex always ends: a test's stand-in. */
export function inlineOrg(org: LiveOrg): PreviewOrg {
  const ask = asker(org);
  let events: OrgEvents | undefined;
  const answer = async <T>(method: OrgMethod, args: unknown[] = [], as?: Caller): Promise<T> => {
    const { result, jobs } = ask(method, args, as);
    if (jobs.length) events?.jobs(jobs);
    return result as T;
  };
  return {
    listen: (given) => void (events = given),
    call: (call, as = {}) => answer('call', [call], as),
    uiCall: (request, as = {}) => answer('uiCall', [request], as),
    runJobs: () => answer('runJobs'),
    reload: () => answer('reload'),
    reset: () => answer('reset'),
    records: (sobject, search, limit) => answer('records', [sobject, search, limit]),
    objectOf: (id) => answer('objectOf', [id]),
    check: (className) => answer('check', [className]),
    userFor: (as) => answer('userFor', [], as),
    userChoices: () => answer('userChoices'),
    calloutMocks: () => answer('calloutMocks'),
    get pendingJobs() {
      return org.pendingJobs;
    },
    running: undefined,
    stop: () => {},
    close: async () => {},
  };
}
