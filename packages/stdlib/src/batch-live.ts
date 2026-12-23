// A batch job in a live org (docs/explanation/design/preview.md): start, each scope's execute and finish are jobs of their own, so each is a transaction of its own. Not recorded.

import type { ApexObject, NativeContext, Value } from '@napex/plugin-api';
import type { JobProgress } from './async-jobs.ts';
import { batchItems } from './batch-run.ts';

/** The most records an execute of a QueryLocator gets, whatever scope was asked for (Apex Developer Guide, Using Batch Apex). */
const MAX_LOCATOR_SCOPE = 2000;

/** Queues one part of a batch as a job with limits of its own; a `fatal` part's failure fails the whole job. */
export type BatchQueue = (from: NativeContext, part: (jc: NativeContext) => void, fatal?: boolean) => void;

/** Runs start() in this job and queues the rest. */
export function startBatch(ctx: NativeContext, job: Value, size: number, id: Value, setStatus: (progress: JobProgress) => void, queue: BatchQueue): void {
  setStatus({ status: 'Processing' });
  const stateful = ctx.instanceOf(job, 'Database.Stateful');
  // With Database.Stateful an execute that succeeds hands its state on; one that fails hands on nothing. Without it each part gets the job as enqueued.
  let held = job;
  const instance = (jc: NativeContext) => jc.copy(stateful ? held : job);
  const context = (jc: NativeContext) => jc.newObject({ name: 'Database.BatchableContext', args: [] }, { id });
  const first = instance(ctx);
  const started = ctx.call(first, 'start', [context(ctx)]);
  if (stateful) held = first;
  const locator = started?.t === 'Ref' && started.v.type.name === 'Database.QueryLocator';
  const { items, list } = batchItems(ctx, started);
  const scopeSize = locator ? Math.min(size, MAX_LOCATOR_SCOPE) : size;
  const scopes: Value[][] = [];
  for (let i = 0; i < items.length; i += scopeSize) scopes.push(items.slice(i, i + scopeSize));
  const total = scopes.length;
  let succeeded = 0;
  setStatus({ status: 'Processing', items: { processed: 0, total } });
  scopes.forEach((records, i) =>
    queue(ctx, (jc) => {
      const scope = jc.construct((list as { v: ApexObject }).v.type, []);
      for (const x of records) jc.call(scope, 'add', [jc.copy(x)]);
      const run = instance(jc);
      setStatus({ status: 'Processing', items: { processed: i + 1, total } });
      jc.call(run, 'execute', [context(jc), scope]);
      if (stateful) held = run;
      succeeded++;
    }),
  );
  queue(ctx, (jc) => {
    setStatus({ status: 'Completed', items: { processed: total, total }, errors: total - succeeded });
    jc.call(instance(jc), 'finish', [context(jc)]);
  }, true);
}
