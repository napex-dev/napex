// The recycle bin of the org store: what a delete takes with it, the lookups it clears, and what an undelete brings back (cases dml/008, 303, 466, 472-474, soql/129).

import type { StoredFields, StoredRecord } from './record-store.ts';

/** What the bin needs of the store around it. */
export interface BinStore {
  get(id: string): StoredRecord | undefined;
  /** A private copy of a stored record, put in the run layer in its place. */
  own(id: string): StoredRecord;
  /** The records that name `id` in a master-detail field, deleted ones too. */
  childrenOf(id: string): string[];
  runningUser(): string | undefined;
}

export function recycleBin({ get, own, childrenOf, runningUser }: BinStore) {
  /** Deletes a record and its master-detail children. `cascadeOf` is the record whose delete took this one; the undelete of that one brings it back. */
  const del = (id: string, cascadeOf: string | undefined, out: string[]): void => {
    const held = get(id);
    if (!held || held.deleted) return;
    const by = runningUser();
    const rec = own(id);
    [rec.deleted, rec.deletedBy] = [true, by];
    if (cascadeOf) {
      rec.cascadeOf = cascadeOf;
      const master = own(cascadeOf);
      master.cascaded = [...(master.cascaded ?? []), id];
    }
    out.push(id);
    for (const c of childrenOf(id)) del(c, id, out);
  };

  /** Applies `step` to a record and to each child its delete cascaded to that is still in the bin, down the tree. */
  const sweep = (id: string, out: string[], step: (rec: StoredRecord) => void): void => {
    const rec = own(id);
    const named = rec.cascaded ?? [];
    step(rec);
    out.push(id);
    for (const c of new Set([...childrenOf(id), ...named])) {
      const child = get(c);
      if (child?.deleted && !child.emptied && child.cascadeOf === id) sweep(c, out, step);
    }
  };

  /** Stores a lookup's value and nothing else: the record's LastModifiedDate stays (case dml/474). */
  const setLookup = (id: string, key: string, name: string, value: string | null): void => {
    const rec = own(id);
    const fields: StoredFields = new Map(rec.fields);
    fields.set(key, { name, value: value === null ? null : { t: 'String', v: value } });
    rec.fields = fields;
  };

  return {
    delete(id: string, cascadeOf?: string): string[] {
      const out: string[] = [];
      del(id, cascadeOf, out);
      return out;
    },
    /** Clears a lookup that names a deleted record; the record's undelete sets it again where it is still empty. */
    unlink(childId: string, key: string, deletedId: string): void {
      const slot = get(childId)!.fields.get(key);
      if (!slot) return;
      setLookup(childId, key, slot.name, null);
      const gone = own(deletedId);
      gone.unlinked = [...(gone.unlinked ?? []), { id: childId, key }];
    },
    undelete(id: string): string[] {
      const out: string[] = [];
      if (!get(id)?.deleted) return out;
      sweep(id, out, (rec) => {
        rec.deleted = false;
        delete rec.cascadeOf;
        delete rec.cascaded;
        for (const link of rec.unlinked ?? []) {
          const slot = get(link.id)?.fields.get(link.key);
          if (slot && slot.value === null) setLookup(link.id, link.key, slot.name, rec.id);
        }
        delete rec.unlinked;
      });
      return out;
    },
    empty(id: string): string[] {
      const out: string[] = [];
      if (get(id)?.deleted && !get(id)!.emptied) sweep(id, out, (rec) => (rec.emptied = true));
      return out;
    },
  };
}
