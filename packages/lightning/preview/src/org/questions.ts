// What the preview asks of a live org, declared once: the worker answers it, the preview asks it, and what they send each other follows from it.

import type { ApexCall, CallReport, JobReport, LiveOrg, PreviewUser, UiCall, UserChoice } from '@napex/project/live';

export interface Caller {
  user?: UserChoice;
  calloutMock?: string;
}

export type ChosenUser = { user: PreviewUser } | { refused: string };

interface Questions extends Pick<LiveOrg, 'runJobs' | 'reload' | 'reset' | 'records' | 'objectOf' | 'check' | 'userChoices' | 'calloutMocks'> {
  call(call: ApexCall, as?: Caller): CallReport;
  uiCall(request: UiCall, as?: Caller): CallReport;
  userFor(as: Caller): ChosenUser;
}

export type Question = keyof Questions;
export type Given<Q extends Question> = Parameters<Questions[Q]>;
export type Reply<Q extends Question> = ReturnType<Questions[Q]>;

export interface RunningApex {
  run: number;
  what: string;
  since: number;
}

export interface OrgEvents {
  running(running: RunningApex | undefined): void;
  lost(message: string): void;
  jobs(reports: JobReport[]): void;
}

export interface PreviewOrg {
  ask<Q extends Question>(question: Q, ...given: Given<Q>): Promise<Reply<Q>>;
  listen(events: OrgEvents): void;
  readonly pendingJobs: boolean;
  readonly running: RunningApex | undefined;
  stop(run: number, why?: string): void;
  close(): Promise<void>;
}

const NOBODY = JSON.stringify([null, null]);

export type Answerer = <Q extends Question>(question: Q, given: Given<Q>) => { reply: Reply<Q>; jobs: JobReport[] };

export function answerer(org: LiveOrg): Answerer {
  let applied: string | undefined = NOBODY;
  let jobs: JobReport[] = [];

  const become = (as: Caller): string | undefined => {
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

  const asCaller = (as: Caller, run: () => CallReport): CallReport => {
    const refused = become(as);
    return refused === undefined ? run() : { outcome: { kind: 'problem', message: refused }, debug: [], warnings: [], ms: 0 };
  };

  const questions: Questions = {
    call: (call, as = {}) => asCaller(as, () => org.call(call)),
    uiCall: (request, as = {}) => asCaller(as, () => org.uiCall(request)),
    userFor(as) {
      const refused = become(as);
      return refused === undefined ? { user: org.currentUser() } : { refused };
    },
    runJobs: () => org.runJobs(),
    reload: () => org.reload(),
    reset: () => org.reset(),
    records: (sobject, search, limit) => org.records(sobject, search, limit),
    objectOf: (id) => org.objectOf(id),
    check: (className) => org.check(className),
    userChoices: () => org.userChoices(),
    calloutMocks: () => org.calloutMocks(),
  };

  return <Q extends Question>(question: Q, given: Given<Q>) => {
    jobs = [];
    const reply = (questions[question] as (...args: Given<Q>) => Reply<Q>)(...given);
    return { reply, jobs };
  };
}

export function inlineOrg(org: LiveOrg): PreviewOrg {
  const answer = answerer(org);
  let events: OrgEvents | undefined;
  return {
    async ask(question, ...given) {
      const { reply, jobs } = answer(question, given);
      if (jobs.length) events?.jobs(jobs);
      return reply;
    },
    listen: (heard) => void (events = heard),
    get pendingJobs() {
      return org.pendingJobs;
    },
    running: undefined,
    stop: () => {},
    close: async () => {},
  };
}
