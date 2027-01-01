// What a transaction of a live org came to: its report with warnings and debug lines, and what a throw of it means.

import { ApexException, leaveOutFlag, NotImplementedError } from '@napex/apex-model';
import { ApexStopped, ApexSyntaxError, UnitProblem, type DebugLine, type Transaction } from '@napex/apex-interpreter';
import { auraErrorBody } from '@napex/apex-classes';
import type { CallOutcome, CallReport } from './live-org.ts';

export interface Ran {
  outcome: CallOutcome;
  debug: DebugLine[];
}

export type Report = (body: () => Ran) => CallReport;

export const notStarted = (outcome: CallOutcome): Ran => ({ outcome, debug: [] });

export function reporter(): { warn(message: string): void; report: Report } {
  let warnings: string[] = [];
  const ranOf = (body: () => Ran): Ran => {
    try {
      return body();
    } catch (err) {
      return notStarted(failureOf(err, undefined));
    }
  };
  return {
    warn: (message) => void warnings.push(message),
    report(body) {
      const start = performance.now();
      warnings = [];
      const { outcome, debug } = ranOf(body);
      return { outcome, debug, warnings: [...new Set(warnings)], ms: performance.now() - start };
    },
  };
}

export function problemOf(err: unknown): CallOutcome {
  if (err instanceof ApexSyntaxError) return { kind: 'problem', message: err.errors[0]!.message, file: err.file, line: err.errors[0]!.line };
  if (err instanceof UnitProblem) return { kind: 'problem', ...err.problem };
  if (err instanceof NotImplementedError) return { kind: 'gap', message: err.canLeaveOut ? `${err.message}. To run without it: ${leaveOutFlag(err.canLeaveOut)}` : err.message };
  return { kind: 'problem', message: err instanceof Error ? err.message : String(err) };
}

export function lookupProblem(err: unknown): string {
  const outcome = failureOf(err, undefined);
  return 'message' in outcome ? outcome.message : String(err);
}

export function failureOf(err: unknown, tx: Transaction | undefined): CallOutcome {
  if (err instanceof ApexException && tx) {
    try {
      const body = auraErrorBody(tx.ctx, err, () => tx.stackTrace(err));
      return { kind: 'error', error: { status: 500, statusText: 'Server Error', ok: false, headers: {}, body } };
    } catch (inner) {
      return failureOf(inner, undefined);
    }
  }
  if (err instanceof ApexStopped) return { kind: 'stopped', message: 'stopped; nothing it changed was kept' };
  if (err instanceof RangeError && /call stack/i.test(err.message)) return { kind: 'gap', message: 'not implemented: Apex call depth beyond the JS stack (run Node with --stack-size=4000)' };
  if (err instanceof NotImplementedError || err instanceof ApexSyntaxError || err instanceof UnitProblem) return problemOf(err);
  return { kind: 'gap', message: `not implemented: Napex failed (${err instanceof Error ? err.message : String(err)})` };
}
