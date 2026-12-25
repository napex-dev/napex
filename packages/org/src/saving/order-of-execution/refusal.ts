// A row a phase refuses: its errors are noted, and a parent save that was for it is held.

import type { Mark, OrgRun } from '../../records/index.ts';
import type { Attempt, AttemptRow, RowError, RowResult } from './types.ts';

export function holdRollups(run: OrgRun, id: string, state: Mark): void {
  (run.saves.heldRollups ??= new Map()).set(id, state);
}

export function failRow(at: Attempt, row: AttemptRow, errors: RowError[]): void {
  if (at.parentBaseline) holdRollups(at.host.run, row.id!, at.parentBaseline);
  at.errors.set(row.index, errors);
}

export function refuseOnError(at: Attempt, row: AttemptRow, results: RowResult[]): boolean {
  const errors = results.find((r) => r.errors.length)?.errors;
  if (errors) failRow(at, row, errors);
  return !!errors;
}
