// What a user may leave out of a run because Napex cannot run it: how --leave-out names it, and the Gap that offers it (docs/explanation/design/saves.md).

import { LEAVABLE_TYPES, NotImplementedError, type Leavable } from './gap.ts';

export const leavable = (type: (typeof LEAVABLE_TYPES)[number], name: string): Leavable => `${type}:${name}`;

export function leavableNamed(text: string): Leavable | undefined {
  const [, type, name] = /^(\w+):\s*(\S.*)$/.exec(text) ?? [];
  const known = LEAVABLE_TYPES.find((t) => t.toLowerCase() === type?.toLowerCase());
  return known && leavable(known, name!);
}

export const leaveOutFlag = (what: Leavable): string => `--leave-out ${/\s/.test(what) ? `"${what}"` : what}`;

export type LeavesOut = (what: Leavable, starts: () => boolean) => boolean;

export function orLeaveOut<T>(what: Leavable, run: () => T): T {
  try {
    return run();
  } catch (err) {
    if (err instanceof NotImplementedError && err.kind === 'platform') err.canLeaveOut ??= what;
    throw err;
  }
}
