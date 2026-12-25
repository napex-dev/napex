// One full conformance check or full test run at a time on a machine, across worktrees: each waits for its turn, and says for whom.

import { withMachineLock, type LockOptions } from './machine-lock.ts';

export function inFullRunTurn<T>(run: () => T | Promise<T>, options?: LockOptions): Promise<T> {
  return withMachineLock('full-run', run, {
    onWait: (holder) => process.stderr.write(`waiting for another full run on this machine${holder ? ` (process ${holder.pid} in ${holder.cwd})` : ''}\n`),
    ...options,
  });
}
