// A malformed address a before trigger leaves in an Email field, one the store did not already hold: the given ones were refused before any trigger ran (case dml/915).

import { NotImplementedError, findField, sobjectOf } from '@napex/apex-model';
import { failRow } from '../order-of-execution/refusal.ts';
import { sobject } from '../order-of-execution/rows.ts';
import type { Attempt, AttemptRow } from '../order-of-execution/types.ts';
import { badAddress, holdsAddress } from './email-address.ts';

function newlyBad(at: Attempt, row: AttemptRow) {
  const bad = badAddress(at.describe, sobject(row.incoming!).fields, at.host.loc);
  const stored = bad && row.outgoing ? sobjectOf(row.outgoing)!.fields.get(bad.field)?.value : undefined;
  return bad && holdsAddress(stored, bad.value) ? null : bad;
}

export function checkTriggerSetAddresses(at: Attempt, rows: AttemptRow[]): () => void {
  const { host, describe: d } = at;
  const unbuilt = () => new NotImplementedError(`a malformed email address set on ${d.name} during the save, by other than its one before trigger`, host.loc);
  if (rows.some((row) => newlyBad(at, row))) throw unbuilt();
  return () => {
    for (const row of rows) {
      const bad = newlyBad(at, row);
      if (!bad) continue;
      const triggers = host.triggers.on(d.name, `before ${row.kind === 'insert' ? 'insert' : 'update'}`);
      if (triggers.length !== 1) throw unbuilt();
      const message = `${triggers[0]!.name}: data changed by trigger for field ${findField(d, bad.field)!.label ?? bad.error.fields[0]}: invalid email address: (value has been hidden)`;
      failRow(at, row, [{ code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message, fields: [] }]);
    }
  };
}
