// Order of execution, phase copies: the trigger copies of a row (prior, outgoing, incoming), and on a new record its record type, field defaults and owner, before any flow or trigger.

import { string } from '@napex/apex-model';
import { autoNumberFields, noteEntries } from '../../records/index.ts';
import { fillInsertDefaults } from '../order-of-execution/default-fields.ts';
import { canonicalPicklists } from '../order-of-execution/picklist-values.ts';
import { record, sobject } from '../order-of-execution/rows.ts';
import { trimText } from '../order-of-execution/text-trim.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase } from '../order-of-execution/types.ts';

function makeCopies(at: Attempt, rows: AttemptRow[]): void {
  const { store, describe: d } = at;
  for (const row of rows) {
    row.prior = row.kind === 'insert' ? undefined : store.records.get(row.id!);
    row.outgoing = row.prior && record(d, at.priorFields?.get(row.id!) ?? row.prior.fields, true);
    const own = new Map(sobject(row.record).fields);
    for (const f of autoNumberFields(d)) own.delete(f.name.toLowerCase());
    row.incoming = row.kind === 'delete' ? undefined : row.kind === 'insert' ? record(d, own) : record(d, new Map([...row.prior!.fields, ...own]));
    const idSlot = row.kind === 'update' && row.id && row.incoming ? sobject(row.incoming).fields.get('id') : undefined;
    if (idSlot) idSlot.value = string(row.id!);
    if (row.prior) noteEntries(at.host.run, d, row.prior.fields, 'tried');
    if (row.incoming) {
      trimText(d, row.incoming, row.kind === 'insert' && !!at.ofFlow);
      canonicalPicklists(d, row.incoming, store.records, (name) => at.host.sobject(name));
    }
  }
}

export const copies: Phase = (at) => {
  const rows = liveRows(at);
  if (rows[0]?.kind === 'undelete') {
    for (const row of rows) row.incoming = record(at.describe, at.store.records.get(row.id!)!.fields);
    return;
  }
  makeCopies(at, rows);
  fillInsertDefaults(at, rows);
};
