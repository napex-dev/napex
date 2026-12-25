// The org store's seed layer: the existing records, frozen and indexed once and shared by every store built from them (docs/explanation/design/data.md), and the keys both layers index by.

import { lowerName, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { StoredRecord } from './stored-record.ts';
import { SealedMap } from '@napex/apex-values';
import { indexEntries } from './unique-values.ts';

export interface SeedInput {
  describe: SObjectDescribe;
  id: string;
  fields: readonly { name: string; value: Value }[];
}

export interface SeedLayer {
  readonly byId: ReadonlyMap<string, StoredRecord>;
  readonly byObject: ReadonlyMap<string, readonly string[]>;
  readonly children: ReadonlyMap<string, readonly string[]>;
}

export const lowercase = lowerName;

export const objectKey = (d: SObjectDescribe): string => lowercase(d.name);

const MASTER_FIELDS = new WeakMap<SObjectDescribe, string[]>();

function masterFields(d: SObjectDescribe): string[] {
  let keys = MASTER_FIELDS.get(d);
  if (!keys) MASTER_FIELDS.set(d, (keys = d.fields.filter((f) => f.cascadeDelete).map((f) => f.name.toLowerCase())));
  return keys;
}

export function mastersOf(rec: StoredRecord): string[] {
  const out: string[] = [];
  for (const key of masterFields(rec.describe)) {
    const v = rec.fields.get(key)?.value;
    if (v && v.t === 'String' && v.v) out.push(v.v);
  }
  return out;
}

const SEEDS = new WeakMap<readonly object[], SeedLayer>();

export function seedLayer<T extends object>(list: readonly T[], make: (item: T) => SeedInput): SeedLayer {
  let layer = SEEDS.get(list);
  if (!layer) {
    const byId = new SealedMap<string, StoredRecord>();
    const byObject = new SealedMap<string, string[]>();
    const children = new SealedMap<string, string[]>();
    for (const item of list) {
      const r = make(item);
      const fields = new SealedMap<string, { name: string; value: Value }>();
      for (const f of r.fields) fields.set(lowercase(f.name), Object.freeze(f));
      const rec: StoredRecord = Object.freeze({ id: r.id, describe: r.describe, fields: fields.seal(), deleted: false });
      byId.set(r.id, rec);
      const key = objectKey(r.describe);
      const rows = byObject.get(key);
      if (rows) rows.push(r.id);
      else byObject.set(key, [r.id]);
      for (const m of mastersOf(rec)) {
        const kids = children.get(m);
        if (kids) kids.push(r.id);
        else children.set(m, [r.id]);
      }
    }
    for (const ids of byObject.values()) Object.freeze(ids);
    for (const ids of children.values()) Object.freeze(ids);
    layer = { byId: byId.seal(), byObject: byObject.seal(), children: children.seal() };
    SEEDS.set(list, layer);
  }
  return layer;
}

const UNIQUE = new WeakMap<SeedLayer, Map<string, Map<string, string[]>>>();

export function seedHolders(seed: SeedLayer, entry: string): readonly string[] {
  const object = entry.slice(0, entry.indexOf('\0'));
  let held = UNIQUE.get(seed);
  if (!held) UNIQUE.set(seed, (held = new Map()));
  let index = held.get(object);
  if (!index) {
    held.set(object, (index = new Map()));
    for (const id of seed.byObject.get(object) ?? []) {
      const rec = seed.byId.get(id)!;
      for (const e of indexEntries(rec.describe, rec.fields)) {
        const ids = index.get(e);
        if (ids) ids.push(id);
        else index.set(e, [id]);
      }
    }
  }
  return index.get(entry) ?? [];
}
