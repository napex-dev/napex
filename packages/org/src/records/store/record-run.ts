// The org store's run layer: the records a run changed, with their indexes, and its versions: a mark costs nothing to take, a rollback what changed since (docs/explanation/design/data.md).

import type { StoredRecord } from './stored-record.ts';
import { mastersOf, objectKey } from './record-seed.ts';
import { indexEntries } from './unique-values.ts';

type Index = Map<string, Set<string>>;

type Step =
  | { kind: 'record'; id: string; to: StoredRecord | null | undefined }
  | { kind: 'changes'; to: Map<string, StoredRecord | null> }
  | { kind: 'add' | 'take'; index: Index; key: string; id: string }
  | { kind: 'entry'; index: Index; key: string; to: Set<string> | undefined };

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
  private changes = new Map<string, StoredRecord | null>();
  private byObject: Index = new Map();
  private children: Index = new Map();
  private unique: Index = new Map();
  private readonly lost = new Set<string>();
  private at: Version = {};
  private back: Step[] = [];
  private readonly changed: (object: string) => void;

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

  leaves(object: string): boolean {
    return !this.byObject.has(object) && !this.lost.has(object);
  }

  childrenOf(master: string): Iterable<string> {
    return this.children.get(master) ?? [];
  }

  holdersOf(entry: string): Iterable<string> {
    return this.unique.get(entry) ?? [];
  }

  entries(): Iterable<[string, StoredRecord | null]> {
    return this.changes;
  }

  size(): number {
    return this.changes.size + sizeOf(this.byObject) + sizeOf(this.children);
  }

  put(rec: StoredRecord): void {
    const { id } = rec;
    const held = this.changes.get(id);
    this.setRecord(id, rec);
    this.add(this.byObject, objectKey(rec.describe), id);
    const masters = mastersOf(rec);
    if (held) for (const m of mastersOf(held)) if (!masters.includes(m)) this.remove(this.children, m, id);
    for (const m of masters) this.add(this.children, m, id);
    for (const entry of indexEntries(rec.describe, rec.fields)) this.add(this.unique, entry, id);
  }

  purge(rec: StoredRecord, inSeed: boolean): void {
    const { id } = rec;
    if (inSeed) {
      this.setRecord(id, null);
      this.lost.add(objectKey(rec.describe));
      this.changed(objectKey(rec.describe));
    } else if (this.changes.has(id)) {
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

  rollback(to: Version): void {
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

  copy(changed: (object: string) => void): RunLayer {
    const out = new RunLayer(changed);
    out.changes = new Map(this.changes);
    out.byObject = copyIndex(this.byObject);
    out.children = copyIndex(this.children);
    out.unique = copyIndex(this.unique);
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

  private remove(index: Index, key: string, id: string): void {
    const ids = index.get(key);
    if (!ids?.has(id)) return;
    const rest = new Set(ids);
    rest.delete(id);
    this.back.push(this.take({ kind: 'entry', index, key, to: rest.size ? rest : undefined }));
  }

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
