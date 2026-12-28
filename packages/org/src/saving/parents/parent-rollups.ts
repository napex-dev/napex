// The parent save (docs/explanation/design/saves.md, cases dml/150-154): a child's change that touches what a parent's roll-ups read saves the parent, with its update triggers and save checks, and a failure there fails the child's row.

import { findField, sobjectOf, type ApexObject, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { StoredFields } from '../../records/index.ts';
import type { SaveHost } from '../save-host.ts';
import type { ChildChange, RowError } from '../order-of-execution/types.ts';
import { underFirstFields } from '../order-of-execution/fire.ts';
import { fieldValue, fieldsSource, emptyRollupValue, rollupValue } from '../../formulas/index.ts';
import { atMark, type Mark, type OrgRun, type HeldStore } from '../../records/index.ts';
import { PLATFORM_ROLLUPS, type PlatformRollup } from './platform-rollups.ts';

export type SaveParents = (parent: SObjectDescribe, ids: string[]) => Map<string, RowError[]>;

interface Link {
  lookup: string;
  parent: SObjectDescribe;
  reads: Set<string>;
}

const links = new WeakMap<SObjectDescribe, Link[]>();

function linksOf(host: SaveHost, d: SObjectDescribe): Link[] {
  let found = links.get(d);
  if (found) return found;
  found = [];
  for (const f of d.fields) {
    if (f.type !== 'reference') continue;
    for (const name of f.referenceTo ?? []) {
      const parent = host.sobject(name);
      const rollups = (parent?.fields ?? []).filter((p) => p.rollup && p.rollup.child.toLowerCase() === d.name.toLowerCase() && p.rollup.field.toLowerCase() === f.name.toLowerCase());
      if (!parent || !rollups.length) continue;
      const reads = new Set(rollups.flatMap((p) => [...(p.rollup!.summarized ? [p.rollup!.summarized] : []), ...(p.rollup!.filters ?? []).map((x) => x.field)]).map((n) => n.toLowerCase()));
      found.push({ lookup: f.name.toLowerCase(), parent, reads });
    }
  }
  for (const r of platformRollups(d.name)) {
    const parent = host.sobject(r.parent);
    if (parent) found.push({ lookup: r.lookup.toLowerCase(), parent, reads: new Set([r.summarized.toLowerCase()]) });
  }
  links.set(d, found);
  return found;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const platformRollups = (child: string): PlatformRollup[] => PLATFORM_ROLLUPS.filter((r) => same(r.child, child));

export function platformRollupFields(host: SaveHost, d: SObjectDescribe, id: string, child: SObjectDescribe): [string, { name: string; value: Value }][] {
  return platformRollups(child.name)
    .filter((r) => same(r.parent, d.name))
    .map((r): [string, { name: string; value: Value }] => {
      const field = findField(d, r.field)!;
      const rollup = { ...field, rollup: { op: r.op, child: r.child, field: r.lookup, summarized: r.summarized } };
      return [field.name.toLowerCase(), { name: field.name, value: rollupValue(host.formulas, id, rollup) }];
    });
}

const text = (host: SaveHost, v: Value | undefined): string | null => (v === null || v === undefined ? null : host.textOf(v));

function read(host: SaveHost, d: SObjectDescribe, fields: StoredFields, name: string): string | null {
  const f = findField(d, name);
  return f ? text(host, fieldValue(host.formulas, fieldsSource(host.formulas, d, fields), f, 0)) : null;
}

export function parentSaveErrors(host: SaveHost, d: SObjectDescribe, changes: ChildChange[], baseline: Mark, save: SaveParents): Map<number, RowError[]> {
  const { store } = host.run;
  const errors = new Map<number, RowError[]>();
  for (const link of linksOf(host, d)) {
    const touched = new Map<string, number[]>();
    const touch = (id: Value | undefined, index: number) => {
      const parent = id?.t === 'String' ? store.records.get(id.v) : undefined;
      if (id?.t !== 'String' || !parent || parent.deleted) return;
      touched.set(id.v, [...(touched.get(id.v) ?? []), index]);
    };
    for (const c of changes) {
      const was = c.before?.get(link.lookup)?.value;
      const is = c.after?.get(link.lookup)?.value;
      if (!c.before || !c.after || text(host, was) !== text(host, is)) {
        touch(was, c.index);
        if (text(host, was) !== text(host, is)) touch(is, c.index);
      } else if ([...link.reads].some((name) => atMark(store, baseline, () => read(host, d, c.before!, name)) !== read(host, d, c.after!, name))) {
        touch(is, c.index);
      }
    }
    if (!touched.size) continue;
    for (const [id, refused] of save(link.parent, [...touched.keys()])) {
      for (const index of touched.get(id) ?? []) if (!errors.has(index)) errors.set(index, underFirstFields(refused));
    }
  }
  return errors;
}

const rollups = new WeakMap<SObjectDescribe, FieldDescribe[]>();

function rollupFields(d: SObjectDescribe): FieldDescribe[] {
  let found = rollups.get(d);
  if (!found) rollups.set(d, (found = d.fields.filter((f) => f.rollup)));
  return found;
}

export function showRollups(host: SaveHost, store: HeldStore, d: SObjectDescribe, records: ApexObject[] | null, state?: Mark | 'no children'): void {
  if (!rollupFields(d).length || !records?.length) return;
  const show = () => {
    for (const r of records) {
      const s = sobjectOf(r)!;
      const id = s.fields.get('id')?.value;
      for (const f of rollupFields(d)) {
        const value = state === 'no children' || id?.t !== 'String' ? emptyRollupValue(f) : rollupValue(host.formulas, id.v, f);
        s.fields.set(f.name.toLowerCase(), { name: f.name, value });
      }
    }
  };
  if (state && state !== 'no children') atMark(store, state, show);
  else show();
}

export function withoutRollups(d: SObjectDescribe, fields: StoredFields): StoredFields {
  if (!rollupFields(d).length) return fields;
  const out: StoredFields = new Map(fields);
  for (const f of rollupFields(d)) out.delete(f.name.toLowerCase());
  return out;
}

export function releasingRollups<T>({ saves }: OrgRun, save: () => T): T {
  const outer = saves.heldRollups;
  saves.heldRollups = new Map(outer);
  try {
    return save();
  } finally {
    saves.heldRollups = outer;
  }
}
