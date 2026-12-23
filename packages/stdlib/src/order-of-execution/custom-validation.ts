// Order of execution, phase custom validation: the errors a trigger added to a row, then the validation rules, the required fields and the save path's own checks, on the record the before triggers left.

import { fieldErrors, truncateText } from '../field-checks.ts';
import { canonicalMultiPicklists } from './picklist-values.ts';
import { lookupFilterRefusals } from '../lookup-filter.ts';
import { holdRollups } from '../parent-save.ts';
import { customValidationErrors, type SaveCheck } from '../save-checks.ts';
import { restrictedDeleteRefusal } from './delete-relations.ts';
import { addedError } from './fire.ts';
import { ownFields, sobject } from './rows.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase, type RowError, type RowResult } from './types.ts';

/** Fails a row of the attempt in a save check phase: a parent save's baseline keeps the roll-up values the row would have changed. */
export function failRow(at: Attempt, row: AttemptRow, errors: RowError[]): void {
  if (at.parentBaseline) holdRollups(at.store, row.id!, at.parentBaseline);
  at.errors.set(row.index, errors);
}

/** Fails the row with the first error of a save the platform made for it (`at.saveCreated`), when it has one. Whether it did. */
export function refuseOnError(at: Attempt, row: AttemptRow, results: RowResult[]): boolean {
  const errors = results.find((r) => r.errors.length)?.errors;
  if (errors) failRow(at, row, errors);
  return !!errors;
}

/** What a save check is given of a row: the record as its before triggers left it, and the rows this attempt has stored or will store. */
export function checkOf(at: Attempt, row: AttemptRow): SaveCheck {
  const incoming = sobject(row.incoming!);
  const insert = row.kind === 'insert';
  return { ctx: at.ctx, store: at.store, describe: incoming.describe, insert, set: ownFields(row.record), fields: incoming.fields, prior: row.prior, id: insert ? null : row.id, sameCall: at.sameCall, options: at.options };
}

/**
 * The checks run on the record the before triggers left (case triggers/014). A row whose trigger added an error reports
 * that and nothing else. Failed rows are left on the attempt: a failed row undoes the attempt, which the save then
 * repeats without it (cases triggers/007, 008).
 */
export const customValidation: Phase = (at) => {
  at.checked = liveRows(at);
  for (const row of at.checked) {
    // An undelete runs no validation rule and no required check (case dml/155).
    if (row.kind === 'undelete') continue;
    const added = addedError(row.incoming ?? row.outgoing);
    if (added) {
      failRow(at, row, [added]);
      continue;
    }
    // A delete a related record forbids is refused here, after the before delete triggers (case dml/475).
    const held = row.kind === 'delete' ? restrictedDeleteRefusal(at.ctx, at.store, row.id!) : null;
    if (held) {
      failRow(at, row, [held]);
      at.abandoned = true;
    }
    if (!row.incoming) continue;
    const check = checkOf(at, row);
    const incoming = sobject(row.incoming);
    canonicalMultiPicklists(at.describe, row.incoming);
    if (at.options?.allowFieldTruncation || sobject(row.record).allowFieldTruncation) truncateText(incoming);
    const failed = customValidationErrors(check, () => fieldErrors(at.ctx, incoming));
    // Lookup filters are checked only on a row the rules and the fields pass (case dml/543).
    const errors = failed.length ? failed : lookupFilterRefusals(at.ctx, incoming);
    if (errors.length) failRow(at, row, errors);
  }
};
