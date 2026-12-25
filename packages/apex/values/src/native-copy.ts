// The copy hook for native classes whose state is an immutable value: a job's copy is the same value.

import type { ApexObject, NativeContext } from '@napex/apex-model';

export function immutableCopy(_ctx: NativeContext, self: ApexObject): unknown {
  return self.native;
}
