// A batch job in a live org (docs/explanation/design/preview.md): start, each scope's execute and finish are jobs of their own, so each is a transaction of its own.

import { ApexException, NotImplementedError, type Value } from '@napex/apex-model';
import type { JobHost } from '../job-host.ts';
import type { JobProgress, JobRow } from '../job-rows.ts';
import { batchItems } from './batch-run.ts';

const MAX_LOCATOR_SCOPE = 2000;

export interface BatchRows {
  job: JobRow;
  worker: (at: JobHost) => JobRow;
}

export type BatchQueue = (from: JobHost, part: (at: JobHost) => void, onFailure?: (error: string | undefined) => JobProgress) => void;

export function startBatch(host: JobHost, job: Value, size: number, id: Value, rows: BatchRows, queue: BatchQueue): void {
  rows.job(host.run, { status: 'Processing' });
  const stateful = host.instanceOf(job, 'Database.Stateful');
  let held = job;
  const instance = (at: JobHost) => at.copy(stateful ? held : job);
  const context = (at: JobHost) => at.newObject('Database.BatchableContext', { id });
  const first = instance(host);
  const started = host.call(first, 'start', [context(host)]);
  if (stateful) held = first;
  const locator = started?.t === 'Ref' && started.v.type.name === 'Database.QueryLocator';
  const { items, list } = batchItems(host, started);
  if (locator && Math.min(size, items.length) > MAX_LOCATOR_SCOPE) throw new NotImplementedError(`a batch scope over ${MAX_LOCATOR_SCOPE} rows of a query locator`, host.loc);
  const scopes: Value[][] = [];
  for (let i = 0; i < items.length; i += size) scopes.push(items.slice(i, i + size));
  const total = scopes.length;
  let succeeded = 0;
  let firstError: string | undefined;
  const worker = total ? rows.worker(host) : undefined;
  worker?.(host.run, { status: 'Queued', items: { processed: 0, total } });
  rows.job(host.run, { status: 'Processing', items: { processed: 0, total } });
  scopes.forEach((records, i) =>
    queue(host, (at) => {
      const scope = at.emptyListLike(list);
      for (const x of records) at.call(scope, 'add', [at.copy(x)]);
      const running = instance(at);
      rows.job(at.run, { status: 'Processing', items: { processed: i + 1, total } });
      try {
        at.call(running, 'execute', [context(at), scope]);
      } catch (err) {
        if (err instanceof ApexException) firstError ??= err.message;
        throw err;
      }
      if (stateful) held = running;
      succeeded++;
    }),
  );
  queue(host, (at) => {
    rows.job(at.run, { status: 'Completed', items: { processed: total, total }, errors: total - succeeded, error: firstError });
    worker?.(at.run, { status: 'Completed', items: { processed: total, total }, errors: total - succeeded });
    at.call(instance(at), 'finish', [context(at)]);
  }, () => ({ status: 'Failed' }));
}
