import { NotImplementedError, type NativeContext } from '@napex/apex-model';
import type { CarriedStates, QueuedJob, Runtime, Transaction } from '@napex/apex-interpreter';
import { orgRun, splitRecords } from '@napex/apex-classes/apex-host';
import { adoptRecords, ensureRecords, setLiveCalloutMock, type Snapshot } from '@napex/org/records';
import { unrunEvents } from '@napex/org/saving';
import type { CalloutMock } from './live-mock.ts';
import type { CallOutcome } from './live-org.ts';
import { failureOf, type Ran } from './live-outcome.ts';
import type { ChosenUser } from './live-user.ts';
import { commitTransaction } from '../run/index.ts';

interface Caller {
  user?: ChosenUser;
  mock?: CalloutMock;
}

export interface Answer {
  outcome: CallOutcome;
  keep: boolean;
  refuseJobs?: string;
}

export interface LiveTransactions {
  run(runtime: Runtime, caller: Caller, work: (tx: Transaction) => Answer): Ran;
  runJob(): Ran;
  read<T>(runtime: Runtime, caller: Caller, look: (ctx: NativeContext) => T): T;
  reload(): CallOutcome | undefined;
  reset(): void;
  readonly cachedTypes: readonly string[];
  readonly queued: number;
  readonly nextJob: string | undefined;
}

export function liveTransactions(warn: (message: string) => void): LiveTransactions {
  let states: CarriedStates | undefined;
  let snapshot: Snapshot | undefined;
  const ids = new Map<string, number>();
  let cachedTypes: string[] = [];
  let queue: { job: QueuedJob; mock: CalloutMock | undefined }[] = [];

  const answerCallouts = (tx: Transaction, mock: CalloutMock): void => {
    if ('missing' in mock) warn(mock.missing);
    setLiveCalloutMock(orgRun(tx.ctx), () => {
      if ('missing' in mock) throw new NotImplementedError(mock.missing);
      return tx.ctx.construct({ name: mock.className, args: [] }, []);
    });
  };

  const prepare = (tx: Transaction, { user, mock }: Caller): void => {
    if (snapshot) for (const warning of adoptRecords(orgRun(tx.ctx), snapshot)) warn(warning);
    if (user) ensureRecords(orgRun(tx.ctx), user.records);
    if (mock) answerCallouts(tx, mock);
  };

  const commit = (tx: Transaction, mock: CalloutMock | undefined, refuseJobs?: string): void => {
    const jobs = tx.takeJobs();
    if (refuseJobs && jobs.length) throw new NotImplementedError(refuseJobs);
    for (const warning of unrunEvents(orgRun(tx.ctx))) warn(warning);
    cachedTypes = commitTransaction(tx.ctx);
    states = tx.states();
    snapshot = undefined;
    queue.push(...jobs.map((job) => ({ job, mock })));
  };

  const attempt = (caller: Caller, begin: () => { transaction: Transaction; work: (tx: Transaction) => Answer }): Ran => {
    let tx: Transaction | undefined;
    try {
      const { transaction, work } = begin();
      tx = transaction;
      prepare(tx, caller);
      const answer = work(tx);
      if (answer.keep) commit(tx, caller.mock, answer.refuseJobs);
      return { outcome: answer.outcome, debug: [...tx.debug] };
    } catch (err) {
      return { outcome: failureOf(err, tx), debug: [...(tx?.debug ?? [])] };
    }
  };

  const started = (runtime: Runtime, { user }: Caller): Transaction => runtime.transaction(states, ids, user?.settings);

  const markFailed = (job: QueuedJob): void => {
    try {
      const { transaction, failed } = job.begin(states);
      if (!failed) return;
      prepare(transaction, {});
      failed();
      commit(transaction, undefined);
      warn("the job's AsyncApexJob row is set to Status 'Failed'; what else the org writes on a failed job is not recorded");
    } catch (err) {
      warn(`the job's AsyncApexJob row could not be set to Failed (${err instanceof Error ? err.message : String(err)})`);
    }
  };

  return {
    run: (runtime, caller, work) => attempt(caller, () => ({ transaction: started(runtime, caller), work })),
    runJob() {
      const { job, mock } = queue.shift()!;
      const ran = attempt({ mock }, () => {
        const { transaction, run } = job.begin(states);
        return {
          transaction,
          work() {
            run();
            return { outcome: { kind: 'result', value: null }, keep: true };
          },
        };
      });
      if (ran.outcome.kind !== 'result') markFailed(job);
      return ran;
    },
    read(runtime, caller, look) {
      const tx = started(runtime, caller);
      prepare(tx, caller);
      return look(tx.ctx);
    },
    reload() {
      queue = [];
      try {
        const held = states && splitRecords(states);
        if (held) [snapshot, states] = [held.records, held.rest];
      } catch (err) {
        states = undefined;
        return failureOf(err, undefined);
      }
    },
    reset() {
      states = undefined;
      snapshot = undefined;
      ids.clear();
      cachedTypes = [];
      queue = [];
    },
    get cachedTypes() {
      return cachedTypes;
    },
    get queued() {
      return queue.length;
    },
    get nextJob() {
      return queue[0]?.job.name;
    },
  };
}
