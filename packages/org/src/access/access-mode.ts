// The mode a call runs in: system mode checks none of the running user's permissions, explicit user mode checks more (docs/explanation/design/access.md).

import type { SourceLoc, Value } from '@napex/apex-model';
import type { ModeState, OrgRun } from '../records/index.ts';

export interface Caller {
  readonly loc: SourceLoc;
  classSharing(): 'with' | 'without';
  callerApiVersion(): number | undefined;
  equals(a: Value, b: Value): boolean;
}

export function inMode<T>(run: OrgRun, mode: keyof ModeState, fn: () => T): T {
  run.mode[mode]++;
  try {
    return fn();
  } finally {
    run.mode[mode]--;
  }
}

export const systemMode = (run: OrgRun): boolean => run.mode.system > 0;

export const securityEnforced = (run: OrgRun): boolean => run.mode.securityEnforced > 0;

const USER_MODE_BY_DEFAULT = 67;

export const systemByVersion = (run: OrgRun, caller: Caller): boolean => (caller.callerApiVersion() ?? Infinity) < USER_MODE_BY_DEFAULT && run.mode.user === 0;

export const strictMode = (run: OrgRun): boolean => run.mode.user > 0 || run.user.runAs.length > 0;
