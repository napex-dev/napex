// Script cases of several transactions: the scripts between `// next transaction` lines, run one after another in one org, each committed before the next, after the seconds a line waits (`// next transaction after 8 seconds`).

import { ApexException, passTime } from '@napex/apex-model';
import type { CommittedRun, QueuedJob, RunResult, Runtime, Transaction } from '@napex/apex-interpreter';
import { commitTransaction } from '@napex/project';

const NEXT = /^\/\/ next transaction(?: after (\d+) seconds)?\b/;

export const waitsOf = (source: string): number[] => [0, ...source.split('\n').flatMap((line) => { const m = NEXT.exec(line); return m ? [Number(m[1] ?? 0)] : []; })];

export function stepsOf(source: string): string[] {
  const steps: string[][] = [[]];
  source.split('\n').forEach((line, i) => {
    if (NEXT.test(line)) steps.push(Array<string>(i + 1).fill(''));
    else steps.at(-1)!.push(line);
  });
  return steps.map((lines) => lines.join('\n'));
}

export const uncaughtLine = (exception: NonNullable<RunResult['exception']>) => ({ line: exception.line ?? 0, level: 'EXCEPTION', message: `${exception.type}: ${exception.message}` });

function committedRun(): CommittedRun {
  const commit = (tx: Transaction): void => {
    commitTransaction(tx.ctx);
    committing.states = tx.states();
  };
  const runJob = (job: QueuedJob): QueuedJob[] => {
    const { transaction: tx, run } = job.begin(committing.states);
    run();
    const queued = tx.takeJobs();
    commit(tx);
    return queued;
  };
  const markFailed = (job: QueuedJob): void => {
    const { transaction: tx, failed } = job.begin(committing.states);
    if (!failed) return;
    failed();
    commit(tx);
  };
  const committing: CommittedRun = {
    ids: new Map<string, number>(),
    committed(tx) {
      commit(tx);
      const queue = tx.takeJobs();
      for (let job = queue.shift(); job; job = queue.shift()) {
        try {
          queue.push(...runJob(job));
        } catch (err) {
          if (!(err instanceof ApexException)) throw err;
          markFailed(job);
        }
      }
    },
  };
  return committing;
}

export function runSteps(runtime: Runtime, source: string, file: string): RunResult {
  const [first, ...rest] = stepsOf(source);
  if (!rest.length) return runtime.runAnonymous(source, file);
  const committing = committedRun();
  const all: RunResult = { compiled: true, compileProblem: null, debug: [], exception: null, notImplemented: null };
  const waits = waitsOf(source);
  for (const [i, step] of [first!, ...rest].entries()) {
    passTime(waits[i]! * 1000);
    const r = runtime.runAnonymous(step, file, committing);
    if (!r.compiled || r.notImplemented) return { ...r, debug: [...all.debug, ...r.debug] };
    all.debug.push(...r.debug, ...(r.exception ? [uncaughtLine(r.exception)] : []));
  }
  return all;
}
