// The worker thread that holds the live org: one question at a time, each one the host can stop.

import { parentPort, workerData } from 'node:worker_threads';
import type { LiveOrg } from '@napex/project/live';
import { stoppable } from '@napex/apex-interpreter';
import { answerer, type Question } from './questions.ts';
import type { FromWorker, ToWorker } from './workerorg.ts';

const { module, data, flag } = workerData as { module: string; data: unknown; flag: Int32Array };
let serving = 0;
const post = (message: FromWorker) => parentPort!.postMessage(message);
const opened = import(module).then(async (m: { openOrg(data: unknown): LiveOrg }) => {
  const org = await m.openOrg(data);
  org.onJob?.(() => post({ run: serving, job: true }));
  return { org, answer: answerer(org) };
});
opened.catch(() => {});

parentPort!.on('message', async ({ run, question, given }: ToWorker<Question>) => {
  let held: Awaited<typeof opened> | undefined;
  try {
    held = await opened;
    stoppable(flag, run);
    serving = run;
    const { reply, jobs } = held.answer(question, given);
    post({ run, reply, jobs, pending: held.org.pendingJobs });
  } catch (err) {
    post({ run, failed: err instanceof Error ? err.message : String(err), pending: held?.org.pendingJobs ?? false });
  }
});
