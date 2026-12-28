// Order of execution, phase after triggers: the object's after triggers, on the rows as stored, a number given with a negative scale as it was given (case dml/997).

import { Decimal, type ApexObject, type Value } from '@napex/apex-model';
import type { StoredFields } from '../../records/index.ts';
import { showRollups } from '../parents/parent-rollups.ts';
import { holdRollups } from '../order-of-execution/refusal.ts';
import { addedErrors, fire } from '../order-of-execution/fire.ts';
import { record, sobject } from '../order-of-execution/rows.ts';
import { liveRows, type Phase } from '../order-of-execution/types.ts';

const sameNumber = (given: Value, held: Value): boolean => {
  if (given?.t !== 'Decimal' || given.v.scale >= 0 || held?.t !== 'Decimal') return false;
  const [x, y] = Decimal.align(given.v, held.v);
  return x === y;
};

function withGivenExponents(stored: StoredFields, incoming: ApexObject | undefined): StoredFields {
  if (!incoming) return stored;
  const shown = new Map(stored);
  for (const [key, slot] of sobject(incoming).fields) if (sameNumber(slot.value, stored.get(key)?.value ?? null)) shown.set(key, slot);
  return shown;
}

export const afterTriggers: Phase = (at) => {
  const rows = liveRows(at).filter((r) => r.savedAs);
  if (!rows.length) return;
  const { host, store, describe: d, parentBaseline } = at;
  const kind = rows[0]!.kind;
  for (const row of rows) row.stored = kind === 'delete' ? undefined : record(d, new Map([...withGivenExponents(store.records.get(row.savedAs!)!.fields, row.incoming), ...(row.shown ?? [])]), true);
  const news = kind === 'delete' ? null : rows.map((r) => r.stored!);
  const olds = kind === 'insert' || kind === 'undelete' ? null : rows.map((r) => r.outgoing!);
  showRollups(host, store, d, news, kind === 'insert' ? 'no children' : undefined);
  const failure = fire(host, d, kind, false, news, olds);
  for (const row of rows) {
    const errors = failure ? [failure] : addedErrors(row.stored ?? row.outgoing, kind);
    if (!errors) continue;
    if (parentBaseline) holdRollups(host.run, row.savedAs!, parentBaseline);
    at.errors.set(row.index, errors);
  }
};
