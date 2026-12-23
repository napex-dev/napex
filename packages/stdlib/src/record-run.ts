// The org store's run layer: the records a run changed, with their indexes, and its versions: a mark costs nothing to take, a rollback what changed since (docs/explanation/design/data.md).

import type { StoredRecord } from './record-store.ts';
import { mastersOf, objectKey } from './record-seed.ts';

type Index = Map<string, Set<string>>;

/** One step that takes the layer from a version to the one before. */
type Step =
  | { kind: 'record'; id: string; to: StoredRecord | null | undefined }
  | { kind: 'changes'; to: Map<string, StoredRecord | null> }
  | { kind: 'add' | 'take'; index: Index; key: string; id: string }
  | { kind: 'entry'; index: Index; key: string; to: Set<string> | undefined };

/** A state of the layer someone may go back to: how to reach it from another version, unless it is the one the layer was last at. */
export interface Version {
  from?: { version: Version; steps: Step[] };
}

const copyIndex = (index: Index): Index => new Map([...index].map(([key, ids]) => [key, new Set(ids)]));

function sizeOf(index: Index): number {
  let n = 0;
  for (const ids of index.values()) n += ids.size;
  return n;
}

export class RunLayer {
  /** What the run changed, by Id. A purged record is `null`. */
  private changes = new Map<string, StoredRecord | null>();
  /** Ids of the records in `changes` (not the purged ones), by object. */
  private byObject: Index = new Map();
  /** Master Id to the Ids of the layer's records that name it in a master-detail field. */
  private children: Index = new Map();
  /** The objects some seed record of which was purged at some time, rolled back or not. */
  private readonly lost = new Set<string>();
  /** The version the layer was last at, and the steps back to it from now. */
  private at: Version = {};
  private back: Step[] = [];
  private readonly changed: (object: string) => void;

  /** `changed` hears the object of every record put, purged or rolled back. */
  constructor(changed: (object: string) => void) {
    this.changed = changed;
  }

  get(id: string): StoredRecord | null | undefined {
    return this.changes.get(id);
  }

  idsOf(object: string): Iterable<string> {
    return this.byObject.get(object) ?? [];
  }

  holds(object: string): boolean {
    return this.byObject.has(object);
  }

  /** Whether the object's records are the seed's, all of them and unchanged. */
  leaves(object: string): boolean {
    return !this.byObject.has(object) && !this.lost.has(object);
  }

  childrenOf(master: string): Iterable<string> {
    return this.children.get(master) ?? [];
  }

  entries(): Iterable<[string, StoredRecord | null]> {
    return this.changes;
  }

  size(): number {
    return this.changes.size + sizeOf(this.byObject) + sizeOf(this.children);
  }

  /** Puts a record in its place, in the indexes too. The masters it no longer names forget it. */
  put(rec: StoredRecord): void {
    const { id } = rec;
    const held = this.changes.get(id);
    this.setRecord(id, rec);
    this.add(this.byObject, objectKey(rec.describe), id);
    const masters = mastersOf(rec);
    if (held) for (const m of mastersOf(held)) if (!masters.includes(m)) this.remove(this.children, m, id);
    for (const m of masters) this.add(this.children, m, id);
  }

  /** Takes a record out; `null` stays in its place when the seed holds it. */
  purge(rec: StoredRecord, inSeed: boolean): void {
    const { id } = rec;
    if (inSeed) {
      this.setRecord(id, null);
      this.lost.add(objectKey(rec.describe));
      this.changed(objectKey(rec.describe));
    } else if (this.changes.has(id)) {
      // The order of the records is part of the state: the map without the record is a new one, and the old one the way back.
      this.back.push({ kind: 'changes', to: this.changes });
      this.changes = new Map(this.changes);
      this.changes.delete(id);
      this.changed(objectKey(rec.describe));
    }
    this.remove(this.byObject, objectKey(rec.describe), id);
    for (const m of mastersOf(rec)) this.remove(this.children, m, id);
  }

  mark(): Version {
    if (this.back.length) {
      const next: Version = {};
      this.at.from = { version: next, steps: this.back };
      this.at = next;
      this.back = [];
    }
    return this.at;
  }

  /** Goes to a version, an earlier or a later one. The versions stay valid. */
  rollback(to: Version): void {
    // What was done since the last mark has no version to go forward to.
    for (let i = this.back.length - 1; i >= 0; i--) this.take(this.back[i]!);
    this.back = [];
    const path: Version[] = [];
    for (let v = to; v.from; v = v.from.version) path.push(v);
    for (const version of path.reverse()) {
      const { steps } = version.from!;
      const forward: Step[] = [];
      for (let i = steps.length - 1; i >= 0; i--) forward.push(this.take(steps[i]!));
      this.at.from = { version, steps: forward };
      version.from = undefined;
      this.at = version;
    }
  }

  /** A layer of its own with the same records. */
  copy(changed: (object: string) => void): RunLayer {
    const out = new RunLayer(changed);
    out.changes = new Map(this.changes);
    out.byObject = copyIndex(this.byObject);
    out.children = copyIndex(this.children);
    for (const object of this.lost) out.lost.add(object);
    return out;
  }

  private setRecord(id: string, rec: StoredRecord | null): void {
    this.back.push(this.take({ kind: 'record', id, to: rec }));
  }

  private tell(...records: (StoredRecord | null | undefined)[]): void {
    for (const rec of records) if (rec) this.changed(objectKey(rec.describe));
  }

  private add(index: Index, key: string, id: string): void {
    if (index.get(key)?.has(id)) return;
    this.back.push(this.take({ kind: 'add', index, key, id }));
  }

  /** Takes `id` out of an index entry, and the entry too when it is left empty. The entry is replaced, so that its order comes back with it. */
  private remove(index: Index, key: string, id: string): void {
    const ids = index.get(key);
    if (!ids?.has(id)) return;
    const rest = new Set(ids);
    rest.delete(id);
    this.back.push(this.take({ kind: 'entry', index, key, to: rest.size ? rest : undefined }));
  }

  /** Does a step and returns the one that undoes it. */
  private take(step: Step): Step {
    switch (step.kind) {
      case 'record': {
        const held = this.changes.get(step.id);
        if (step.to === undefined) this.changes.delete(step.id);
        else this.changes.set(step.id, step.to);
        this.tell(held, step.to);
        return { kind: 'record', id: step.id, to: held };
      }
      case 'changes': {
        const held = this.changes;
        this.changes = step.to;
        const [more, less] = held.size > step.to.size ? [held, step.to] : [step.to, held];
        for (const [id, rec] of more) if (!less.has(id)) this.tell(rec);
        return { kind: 'changes', to: held };
      }
      case 'add': {
        const ids = step.index.get(step.key);
        if (ids) ids.add(step.id);
        else step.index.set(step.key, new Set([step.id]));
        return { ...step, kind: 'take' };
      }
      case 'take': {
        const ids = step.index.get(step.key)!;
        ids.delete(step.id);
        if (!ids.size) step.index.delete(step.key);
        return { ...step, kind: 'add' };
      }
      case 'entry': {
        const held = step.index.get(step.key);
        if (step.to) step.index.set(step.key, step.to);
        else step.index.delete(step.key);
        return { ...step, to: held };
      }
    }
  }
}
