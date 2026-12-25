// The runtime's job port over the jobs part: a @future call is queued, and at the end of a run the part says what runs.

import type { JobRunnerPort, NativeContext } from '@napex/apex-model';
import { callFuture, jobsAtEnd, type JobHost } from '@napex/org/jobs';

export const jobRunner = (hostOf: (ctx: NativeContext) => JobHost): JobRunnerPort => ({
  future: (ctx, call) => callFuture(hostOf(ctx), call),
  ended: (ctx, run) =>
    jobsAtEnd(hostOf(ctx), run).map((job) => ({
      name: job.name,
      loc: job.loc,
      run: (there) => job.run(hostOf(there)),
      ...(job.failed && { failed: (there, error) => job.failed!(hostOf(there), error) }),
    })),
});
