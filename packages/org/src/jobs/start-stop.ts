// Test.startTest and Test.stopTest: limits, callouts and email of their own between them, and at stopTest the queued jobs run and events reach their triggers; the flows they trigger count in the limits outside (case events/Tst_EventFlow).

import { ApexException } from '@napex/apex-model';
import { closeTestContext, commitWork, openTestContext, type OrgRun } from '../records/index.ts';
import { deliverBeforeFlows } from '../saving/index.ts';
import type { JobHost } from './job-host.ts';
import { runQueued } from './queue.ts';

function finalError(message: string): ApexException {
  const err = new ApexException('System.FinalException', message);
  err.systemCode = true;
  return err;
}

export function startTest(run: OrgRun): void {
  const state = run.jobs;
  if (state.started) throw finalError('Testing already started');
  state.started = true;
  openTestContext(run);
}

export function stopTest(host: JobHost): void {
  const { run } = host;
  const state = run.jobs;
  if (!state.started) throw finalError('Testing has not started');
  if (state.stopped) throw finalError('Testing already stopped');
  state.stopped = true;
  try {
    runQueued(host);
  } finally {
    closeTestContext(run);
  }
  const startFlows = deliverBeforeFlows(run, host.delivery);
  commitWork(run);
  startFlows();
}
