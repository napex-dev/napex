// Running the async jobs a live org's transactions queued, up to a limit at once.

import type { Report } from './live-outcome.ts';
import type { JobReport } from './live-org.ts';
import type { LiveTransactions } from './live-transactions.ts';

export const JOBS_AT_ONCE = 100;

export interface LiveJobs {
  drain(): JobReport[];
  onJob(listener: () => void): void;
}

export function liveJobs(transactions: LiveTransactions, report: Report): LiveJobs {
  let between = () => {};
  return {
    drain() {
      const reports: JobReport[] = [];
      for (let name = transactions.nextJob; name !== undefined && reports.length < JOBS_AT_ONCE; name = transactions.nextJob) {
        between();
        reports.push({ name, ...report(() => transactions.runJob()) });
        if (reports.at(-1)!.outcome.kind === 'stopped') break;
      }
      if (reports.length) between();
      return reports;
    },
    onJob: (listener) => void (between = listener),
  };
}
