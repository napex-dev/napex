// A page's calls: answered by its mocks or by the org as its user, logged, and followed by the jobs they queue.

import type { ApexCall } from '@napex/project/live';
import { answersAdapter } from '@napex/lightning-data';
import type { Caller, ChosenUser, PreviewOrg } from '../org/index.ts';
import { answer, mockedOutcome, mockFor, scenarioOf, type Answer, type CallRequest, type PageRef } from '../states/index.ts';
import type { PreviewLog } from './session-log.ts';
import type { Problems } from './problems.ts';

export interface CallsHost {
  org: PreviewOrg;
  log: PreviewLog;
  problems: Problems;
  base(): string;
  cacheDir: string;
}

const JOB_DELAY = 150;

export type Calls = ReturnType<typeof pageCalls>;

export function pageCalls({ org, log, problems, base, cacheDir }: CallsHost) {
  let jobs: NodeJS.Timeout | undefined;
  let closed = false;
  const users = new Map<string, Promise<ChosenUser>>();

  const runJobsSoon = (delay = JOB_DELAY) => {
    if (!closed && org.pendingJobs) jobs ??= setTimeout(runJobs, delay);
  };
  const dropJobTimer = () => {
    clearTimeout(jobs);
    jobs = undefined;
  };
  async function runJobs(): Promise<void> {
    jobs = undefined;
    for (const job of await org.ask('runJobs')) log.add({ type: 'job', ...job });
    runJobsSoon();
  }

  const pageOf = ({ component, search }: PageRef) => scenarioOf({ base: base(), cacheDir }, component, new URLSearchParams(search));

  async function answerTo(request: CallRequest, name: string): Promise<Answer> {
    const page = request.page && pageOf(request.page);
    if (page?.problem && (page.draftGone || (new URLSearchParams(request.page!.search).has('state') && !page.state))) return answer({ kind: 'problem', message: page.problem.message });
    const mock = page && mockFor(page.mocks, name);
    const outcome = mock && mockedOutcome(mock);
    let report: Answer;
    if (outcome) report = { ...answer(outcome), mocked: true };
    else if (request.adapter && !answersAdapter(request.adapter)) return answer({ kind: 'unmocked' });
    else {
      const as = { user: page?.user, calloutMock: page?.calloutMock };
      try {
        const call = (): ApexCall => ({ className: request.className!, method: request.method!, args: request.args, wire: request.wire });
        report = request.adapter ? await org.ask('uiCall', { adapter: request.adapter, args: request.args }, as) : await org.ask('call', call(), as);
      } catch (err) {
        report = answer({ kind: 'problem', message: (err as Error).message });
      }
    }
    return mock?.delay ? { ...report, delay: mock.delay } : report;
  }

  return {
    async call(request: CallRequest): Promise<Answer> {
      const name = request.adapter ?? `${request.className}.${request.method}`;
      const report = await answerTo(request, name);
      const { outcome } = report;
      if (outcome.kind === 'unmocked') return report;
      log.add({ type: 'call', method: name, args: request.args, wire: request.wire, ...report });
      runJobsSoon();
      if (outcome.kind !== 'problem' || !outcome.file) return report;
      const { code } = problems.reported(outcome);
      return { ...report, outcome: { ...outcome, ...(code && { code }) } };
    },
    userFor(as: Caller) {
      const key = JSON.stringify([as.user ?? null, as.calloutMock ?? null]);
      let held = users.get(key);
      if (!held) users.set(key, (held = org.ask('userFor', as)));
      return held;
    },
    forgetUsers: () => users.clear(),
    runJobsSoon,
    dropJobTimer,
    dispose() {
      closed = true;
      dropJobTimer();
    },
  };
}
