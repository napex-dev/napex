// What a transaction of a live org came to: its report with warnings and debug lines, and what a throw of it means.

import { ApexException, NotImplementedError } from '@napex/plugin-api';
import { ApexStopped, ApexSyntaxError, type Transaction } from '@napex/runtime';
import { auraErrorBody } from '@napex/stdlib';
import type { CallOutcome, CallReport } from './live-org.ts';

/** A report of one transaction: `body` gives the outcome and hands `use` the transaction, whose debug lines are collected. */
export type Report = (body: (use: (tx: Transaction) => Transaction) => CallOutcome) => CallReport;

/** `report`, and the `warn` that collects the warnings of the report being made. */
export function reporter(): { warn(message: string): void; report: Report } {
  let warnings: string[] = [];
  return {
    warn: (message) => void warnings.push(message),
    report(body) {
      const start = performance.now();
      warnings = [];
      let tx: Transaction | undefined;
      let outcome: CallOutcome;
      try {
        outcome = body((used) => (tx = used));
      } catch (err) {
        outcome = failureOf(err, tx);
      }
      return { outcome, debug: [...(tx?.debug ?? [])], warnings: [...new Set(warnings)], ms: performance.now() - start };
    },
  };
}

/** A failure to open the project, or to load its code. */
export function problemOf(err: unknown): CallOutcome {
  if (err instanceof ApexSyntaxError) return { kind: 'problem', message: err.errors[0]!.message, file: err.file, line: err.errors[0]!.line };
  if (err instanceof NotImplementedError) return { kind: 'gap', message: err.message };
  return { kind: 'problem', message: err instanceof Error ? err.message : String(err) };
}

/** What a transaction that threw came to: the component's error for an Apex exception, else a Gap or a problem. */
export function failureOf(err: unknown, tx: Transaction | undefined): CallOutcome {
  if (err instanceof ApexException && tx) {
    try {
      const body = auraErrorBody(tx.ctx, err, () => stackTraceOf(tx, err));
      return { kind: 'error', error: { status: 500, statusText: 'Server Error', ok: false, headers: {}, body } };
    } catch (inner) {
      return failureOf(inner, undefined);
    }
  }
  if (err instanceof ApexStopped) return { kind: 'stopped', message: 'stopped; nothing it changed was kept' };
  // Apex allows 1,000 nested calls; a tree-walker needs ~2 MB of JS stack for that.
  if (err instanceof RangeError && /call stack/i.test(err.message)) return { kind: 'gap', message: 'not implemented: Apex call depth beyond the JS stack (run Node with --stack-size=4000)' };
  if (err instanceof NotImplementedError || err instanceof ApexSyntaxError) return problemOf(err);
  return { kind: 'gap', message: `not implemented: Napex failed (${err instanceof Error ? err.message : String(err)})` };
}

/** Empty where the runtime cannot name the frames (a constructor or an accessor). */
function stackTraceOf(tx: Transaction, err: ApexException): string {
  try {
    return tx.stackTrace(err);
  } catch (inner) {
    if (inner instanceof NotImplementedError) return '';
    throw inner;
  }
}
