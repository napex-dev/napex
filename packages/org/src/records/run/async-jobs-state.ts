// What a run holds about its async jobs beside the job queue: the Queueable count, the duplicate signatures and which jobs were aborted (cases tests/Tst_AbortJob).

import type { Value } from '@napex/apex-model';
import type { JobState, OrgRun } from './run-state.ts';

export function jobAborted(run: OrgRun, id: Value): boolean {
  if (id?.t !== 'String') return false;
  if (run.host.runningLive() && (run.store.records.get(id.v)?.fields.get('status')?.value as { v: string } | null | undefined)?.v === 'Aborted') return true;
  return run.jobs.aborted.has(id.v);
}

export const countQueueable = ({ jobs }: OrgRun): number => ++jobs.queueableJobs[jobs.queueableJobs.length - 1]!;

export function claimSignature({ jobs }: OrgRun, signature: string): boolean {
  if (jobs.signatures.has(signature)) return false;
  jobs.signatures.add(signature);
  return true;
}

export const runningJobKind = ({ jobs }: OrgRun): JobState['running'] => jobs.running;
export const inQueueableBody = ({ jobs }: OrgRun): boolean => jobs.running === 'queueable' && !jobs.current?.inFinalizer;
export const queueableJobsAdded = ({ jobs }: OrgRun): number => jobs.queueableJobs.at(-1)!;
