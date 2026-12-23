// The org store's seed layer: the existing records, frozen and indexed once and shared by every store built from them (docs/explanation/design/data.md), and the keys both layers index by.

import { lowerName, type SObjectDescribe, type Value } from '@napex/plugin-api';
import type { StoredRecord } from './record-store.ts';
import { SealedMap } from './sealed-map.ts';

/** A seed record with the describe of its object. */
export interface SeedInput {
  describe: SObjectDescribe;
  id: string;
  fields: readonly { name: string; value: Value }[];
}

/** The frozen records of a seed, with their indexes. Shared by every store built from it. */
export interface SeedLayer {
  readonly byId: ReadonlyMap<string, StoredRecord>;
  /** The Ids of an object's records, in seed order. */
  readonly byObject: ReadonlyMap<string, readonly string[]>;
  readonly children: ReadonlyMap<string, readonly string[]>;
}

/** A field name in lowercase, as one shared string: the records of an object repeat the same names. */
export const lowercase = lowerName;

export const objectKey = (d: SObjectDescribe): string => lowercase(d.name);

const MASTER_FIELDS = new WeakMap<SObjectDescribe, string[]>();

/** The lowercase names of an object's master-detail fields, worked out once. */
function masterFields(d: SObjectDescribe): string[] {
  let keys = MASTER_FIELDS.get(d);
  if (!keys) MASTER_FIELDS.set(d, (keys = d.fields.filter((f) => f.cascadeDelete).map((f) => f.name.toLowerCase())));
  return keys;
}

/** The ids a record's master-detail fields name. */
export function mastersOf(rec: StoredRecord): string[] {
  const out: string[] = [];
  for (const key of masterFields(rec.describe)) {
    const v = rec.fields.get(key)?.value;
    if (v && v.t === 'String' && v.v) out.push(v.v);
  }
  return out;
}

/** The seed layers built so far, by the list they were built from. */
const SEEDS = new WeakMap<readonly object[], SeedLayer>();

/** The seed layer of a list of records, built once per list. `make` turns an item into a seed record. */
export function seedLayer<T extends object>(list: readonly T[], make: (item: T) => SeedInput): SeedLayer {
  let layer = SEEDS.get(list);
  if (!layer) {
    const byId = new SealedMap<string, StoredRecord>();
    const byObject = new SealedMap<string, string[]>();
    const children = new SealedMap<string, string[]>();
    for (const item of list) {
      const r = make(item);
      // The seed's own field is the slot: neither is ever changed in place, and a mirror holds hundreds of thousands.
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
