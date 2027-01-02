// Which values of a multi-select picklist the org knows though its value set lacks them: those a save ever put in the field (cases workflow/020, soql/530).

import type { FieldDescribe, SObjectDescribe, Value } from '@napex/apex-model';
import { atMark } from '../store/held-store.ts';
import type { StoredFields, StoredRecord } from '../store/stored-record.ts';
import type { OrgRun } from './run-state.ts';

export type Knowledge = 'known' | 'unknown' | 'unrecorded';

export function entriesOf(v: Value | undefined): string[] {
  if (v?.t !== 'String') return [];
  return v.v.split(';').map((entry) => entry.trim().toLowerCase()).filter((entry) => entry);
}

const MULTIPLE = new WeakMap<SObjectDescribe, readonly FieldDescribe[]>();

function multiPicklists(d: SObjectDescribe): readonly FieldDescribe[] {
  let out = MULTIPLE.get(d);
  if (!out) MULTIPLE.set(d, (out = d.fields.filter((f) => f.type === 'multipicklist')));
  return out;
}

const entryKey = (d: SObjectDescribe, f: FieldDescribe, entry: string): string => `${d.name}.${f.name}\0${entry}`.toLowerCase();

export function noteEntries(run: OrgRun, d: SObjectDescribe, fields: StoredFields, as: 'tried' | 'saved'): void {
  for (const f of multiPicklists(d)) for (const entry of entriesOf(fields.get(f.name.toLowerCase())?.value)) run.picklistEntries[as].add(entryKey(d, f, entry));
}

export function entryKnowledge(run: OrgRun, d: SObjectDescribe, f: FieldDescribe): (entry: string) => Knowledge {
  const { saved, tried } = run.picklistEntries;
  const listed = new Map(f.picklist?.map((p) => [p.value.toLowerCase(), p.active]));
  const heldBy = (rows: readonly Readonly<StoredRecord>[]) => new Set(rows.flatMap((r) => entriesOf(r.fields.get(f.name.toLowerCase())?.value)));
  const live = () => heldBy(run.store.records.rowsOf(d));
  return (entry) => {
    const key = entryKey(d, f, entry);
    if (listed.get(entry) || saved.has(key) || live().has(entry) || atMark(run.store, run.store.started, live).has(entry)) return 'known';
    const doubted = !f.picklist || listed.has(entry) || tried.has(key) || heldBy(run.store.records.rowsOf(d, { deleted: true })).has(entry);
    return doubted ? 'unrecorded' : 'unknown';
  };
}
