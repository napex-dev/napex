// A live org's setup records keep their Ids across reloads (docs/explanation/design/preview.md): a run numbers them in source order, so a component that sorts first would move the others'.

import { idSuffix } from '@napex/plugin-api';
import type { OpenedProject } from './open.ts';
import type { SetupSet } from './setup.ts';

/** An Id setup.ts numbered, in its 15 or 18 character form. */
const NUMBERED = /[0-9A-Za-z]{3}SB2\d{9}(?:[A-Z0-5]{3})?/g;
const WHOLE = /^[0-9A-Za-z]{3}SB2\d{9}(?:[A-Z0-5]{3})?$/;

type Row = SetupSet['rows'][number];

/** The project with its setup records under the Ids `known` holds, by what names each record; new records are added to it. */
export function keepSetupIds(project: OpenedProject, known: Map<string, string>): OpenedProject {
  return { ...project, setupRecords: (runningUser, organization) => underKnownIds(project.setupRecords(runningUser, organization), known) };
}

function underKnownIds(sets: SetupSet[], known: Map<string, string>): SetupSet[] {
  const rows = new Map<string, { sobject: string; row: Row }>();
  for (const { sobject, rows: held } of sets) {
    for (const row of held) if (typeof row.Id === 'string' && WHOLE.test(row.Id)) rows.set(row.Id.slice(0, 15), { sobject, row });
  }

  // A record is named by its developer name or name, else by all it holds; a reference in either reads as the record it names.
  const names = new Map<string, string>();
  const nameOf = (id: string): string => {
    const found = rows.get(id);
    if (!found) return id;
    let name = names.get(id);
    if (name !== undefined) return name;
    names.set(id, id);
    const { sobject, row } = found;
    const own = row.DeveloperName ?? row.Name;
    const holds = own === undefined || own === null ? Object.entries(row).filter(([field]) => field !== 'Id') : [own, row.Type ?? null];
    name = JSON.stringify([sobject, row.NamespacePrefix ?? null, holds]).replace(NUMBERED, (ref) => (ref.slice(0, 15) === id ? '' : nameOf(ref.slice(0, 15))));
    names.set(id, name);
    return name;
  };

  const keys = new Map<string, string>();
  const seen = new Map<string, number>();
  for (const id of rows.keys()) {
    const name = nameOf(id);
    const n = seen.get(name) ?? 0;
    seen.set(name, n + 1);
    keys.set(id, `${name}#${n}`);
  }

  const taken = new Set(known.values());
  const moved = new Map<string, string>();
  for (const [id, key] of keys) if (known.has(key)) moved.set(id, known.get(key)!);
  for (const [id, key] of keys) {
    if (known.has(key)) continue;
    let free = id;
    for (let n = Number(id.slice(6)) + 1; taken.has(free); n++) free = `${id.slice(0, 6)}${String(n).padStart(9, '0')}`;
    taken.add(free);
    known.set(key, free);
    moved.set(id, free);
  }

  const under = (value: Row[string]): Row[string] => {
    if (typeof value !== 'string' || !WHOLE.test(value)) return value;
    const id = moved.get(value.slice(0, 15));
    return id === undefined ? value : value.length === 18 ? id + idSuffix(id) : id;
  };
  return sets.map(({ sobject, rows: held }) => ({ sobject, rows: held.map((row) => Object.fromEntries(Object.entries(row).map(([field, value]) => [field, under(value!)])) as Row) }));
}
