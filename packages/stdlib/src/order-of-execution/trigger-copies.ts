// Order of execution: the trigger copies of a row (prior, outgoing, incoming), made once per attempt by whichever phase needs them first: the before-save flows or the before triggers.

import { string } from '@napex/plugin-api';
import { autoNumberFields } from '../auto-number.ts';
import { record, sobject } from './rows.ts';
import { canonicalPicklists } from './picklist-values.ts';
import { trimText } from './text-trim.ts';
import type { Attempt, AttemptRow } from './types.ts';

/**
 * Gives each row the copies that automation before the write sees: `prior` (the stored record), `outgoing` (its read-only copy,
 * `$Record__Prior` and Trigger.old) and `incoming` (the copy that is saved, `$Record` and Trigger.new). A row that has them
 * keeps them, so what the before-save flows wrote to `incoming` is what the before triggers see. Not for an undelete.
 */
export function makeCopies(at: Attempt, rows: AttemptRow[]): void {
  const { store, describe: d } = at;
  for (const row of rows) {
    if (row.incoming || row.outgoing) continue;
    row.prior = row.kind === 'insert' ? undefined : store.records.get(row.id!);
    // Trigger.old of a workflow field update's re-fire is the record before the save the rules ran in, not the one the last re-fire stored (case workflow/001).
    row.outgoing = row.prior && record(d, at.priorFields?.get(row.id!) ?? row.prior.fields, true);
    // An auto number the record carries past the compiler is not the save's: no trigger sees it (case dml/374).
    const own = new Map(sobject(row.record).fields);
    for (const f of autoNumberFields(d)) own.delete(f.name.toLowerCase());
    row.incoming = row.kind === 'delete' ? undefined : row.kind === 'insert' ? record(d, own) : record(d, new Map([...row.prior!.fields, ...own]));
    // An upsert matched by an external Id updates the stored row though the record's own Id is null: the trigger sees the stored row's Id.
    const idSlot = row.kind === 'update' && row.id && row.incoming ? sobject(row.incoming).fields.get('id') : undefined;
    if (idSlot) idSlot.value = string(row.id!);
    if (row.incoming) {
      trimText(d, row.incoming);
      canonicalPicklists(d, row.incoming, store.records);
    }
  }
}
