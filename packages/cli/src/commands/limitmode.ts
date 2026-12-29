// What a run does about an approximated limit: `--heap strict|warn|off`.

import type { LimitMode } from '@napex/apex-interpreter';
import { CliError, type Invocation } from '../invocation.ts';

const MODES: readonly string[] = ['strict', 'warn', 'off'] satisfies LimitMode[];

export function limitMode(inv: Invocation, flag: string): LimitMode {
  const given = inv.value(flag) ?? 'warn';
  if (!MODES.includes(given)) throw new CliError(`${flag} needs strict, warn or off, got ${given}`);
  return given as LimitMode;
}
