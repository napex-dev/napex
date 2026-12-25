// What committing a transaction of a committed org does beside keeping its run states.

import type { NativeContext } from '@napex/apex-model';
import { orgRun, settleCache } from '@napex/apex-classes/apex-host';
import { commitFieldHistory } from '@napex/org/saving';

export function commitTransaction(ctx: NativeContext): string[] {
  commitFieldHistory(orgRun(ctx));
  return settleCache(ctx);
}
