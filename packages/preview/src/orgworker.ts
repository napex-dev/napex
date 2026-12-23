// The worker thread that holds the live org: one request at a time, each one the host can stop.

import { parentPort, workerData } from 'node:worker_threads';
import type { JobReport, LiveOrg } from '@napex/project';
import { stoppable } from '@napex/runtime';
import { asker, type Caller, type OrgMethod } from './org.ts';

export interface OrgRequest {
  run: number;
  method: OrgMethod;
  args: unknown[];
  as?: Caller;
}

/** A request's answer, or word that a queued job of it has started or ended. */
export type OrgAnswer = { run: number; job: true } | ({ run: number; job?: never; pending: boolean; jobs?: JobReport[] } & ({ result: unknown } | { failed: string }));

const { module, data, flag } = workerData as { module: string; data: unknown; flag: Int32Array };
/** The request being answered. */
let serving = 0;
const opened = import(module).then(async (m: { openOrg(data: unknown): LiveOrg }) => {
  const org = await m.openOrg(data);
  org.onJob?.(() => parentPort!.postMessage({ run: serving, job: true } satisfies OrgAnswer));
  return { org, ask: asker(org) };
});
// Told again with each request, which answers with the reason.
opened.catch(() => {});

parentPort!.on('message', async ({ run, method, args, as }: OrgRequest) => {
  let held: Awaited<typeof opened> | undefined;
  try {
    held = await opened;
    stoppable(flag, run);
    serving = run;
    const { result, jobs } = held.ask(method, args, as);
    parentPort!.postMessage({ run, result, jobs, pending: held.org.pendingJobs });
  } catch (err) {
    parentPort!.postMessage({ run, failed: err instanceof Error ? err.message : String(err), pending: held?.org.pendingJobs ?? false });
  }
});
