// The parent save (docs/explanation/design/saves.md, cases dml/150-154): a child's change that touches what a parent's roll-ups read saves the parent, with its update triggers and save checks, and a failure there fails the child's row.

import { findField, sobjectOf, type ApexObject, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import type { StoredFields } from './order-of-execution/stored-row.ts';
import type { RowError } from './order-of-execution/index.ts';
import { fieldValue, fieldsSource, storedSource } from './formula-eval.ts';
import { atMark, type Mark, type OrgStore } from './org-store.ts';
import { PLATFORM } from './platform/index.ts';
import { emptyRollupValue, rollupValue } from './rollup.ts';
import type { PlatformRollup } from './order-of-execution/save-plan.ts';

/** One row of a child's DML that was stored: its fields before (none for an insert or an undelete) and after (none for a delete). */
export interface ChildChange {
  index: number;
  before?: StoredFields;
  after?: StoredFields;
}

/** Saves parent records of one object by Id and returns the errors of those the save refused. */
export type SaveParents = (parent: SObjectDescribe, ids: string[]) => Map<string, RowError[]>;

/** A lookup of a child through which a parent object rolls it up, and the child fields those roll-ups read. */
interface Link {
  lookup: string;
  parent: SObjectDescribe;
  reads: Set<string>;
}

const links = new WeakMap<SObjectDescribe, Link[]>();

/** The parents that roll this object up, found through its own lookups: worked out once per object. */
function linksOf(ctx: NativeContext, d: SObjectDescribe): Link[] {
  let found = links.get(d);
  if (found) return found;
  found = [];
  for (const f of d.fields) {
    if (f.type !== 'reference') continue;
    for (const name of f.referenceTo ?? []) {
      let parent: SObjectDescribe | undefined;
      try {
        parent = ctx.sobject(name);
      } catch {
        // A target the mirror lists without a describe rolls nothing up.
      }
      const rollups = (parent?.fields ?? []).filter((p) => p.rollup && p.rollup.child.toLowerCase() === d.name.toLowerCase() && p.rollup.field.toLowerCase() === f.name.toLowerCase());
      if (!parent || !rollups.length) continue;
      const reads = new Set(rollups.flatMap((p) => [...(p.rollup!.summarized ? [p.rollup!.summarized] : []), ...(p.rollup!.filters ?? []).map((x) => x.field)]).map((n) => n.toLowerCase()));
      found.push({ lookup: f.name.toLowerCase(), parent, reads });
    }
  }
  for (const r of platformRollups(d.name)) {
    const parent = ctx.sobject(r.parent);
    if (parent) found.push({ lookup: r.lookup.toLowerCase(), parent, reads: new Set([r.summarized.toLowerCase()]) });
  }
  links.set(d, found);
  return found;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The platform roll-ups the platform layer declares for the children of this object. */
const platformRollups = (child: string): PlatformRollup[] => PLATFORM.flatMap((f) => f.rollups ?? []).filter((r) => same(r.child, child));

/**
 * The fields of a parent the platform keeps as roll-ups of one child (`Opportunity.Amount` of its line items), folded over the stored children now:
 * the parent save that child causes sets them on the parent's update, so its triggers and save checks see the new value, as for a roll-up field.
 * A save another child causes leaves them as they are stored, set by hand or null (cases rollups/001, 002).
 */
export function platformRollupFields(ctx: NativeContext, d: SObjectDescribe, id: string, child: SObjectDescribe): [string, { name: string; value: Value }][] {
  return platformRollups(child.name)
    .filter((r) => same(r.parent, d.name))
    .map((r): [string, { name: string; value: Value }] => {
      const field = findField(d, r.field)!;
      const rollup = { ...field, rollup: { op: r.op, child: r.child, field: r.lookup, summarized: r.summarized } };
      return [field.name.toLowerCase(), { name: field.name, value: rollupValue(ctx, id, rollup, (c, cf) => fieldValue(ctx, storedSource(ctx, c), cf, 0)) }];
    });
}

/** Whether a save of a record of this object may save a parent: its DML then runs as a save attempt, so that a parent's refusal can roll it back. */
export const hasRollupParents = (ctx: NativeContext, d: SObjectDescribe): boolean => linksOf(ctx, d).length > 0;

const text = (ctx: NativeContext, v: Value | undefined): string | null => (v === null || v === undefined ? null : ctx.toString(v));

/** A field's value as a roll-up reads it: a formula or a roll-up of the child is computed. */
function read(ctx: NativeContext, d: SObjectDescribe, fields: StoredFields, name: string): string | null {
  const f = findField(d, name);
  return f ? text(ctx, fieldValue(ctx, fieldsSource(ctx, d, fields), f, 0)) : null;
}

/**
 * The errors a child's rows get from the saves of their parents. The org saves a parent when a child of it is
 * inserted, deleted, undeleted or moved to or from it, and when an update changes a field its roll-ups read: the
 * summarized field or a filter's. An update that changes none of them saves no parent, and a roll-up that ends at
 * the value it had still counts (cases dml/150, 153). All the parents of one object are saved in one call.
 */
export function parentSaveErrors(ctx: NativeContext, store: OrgStore, d: SObjectDescribe, changes: ChildChange[], baseline: Mark, save: SaveParents): Map<number, RowError[]> {
  const errors = new Map<number, RowError[]>();
  for (const link of linksOf(ctx, d)) {
    /** Parent Id → the rows that touch it. */
    const touched = new Map<string, number[]>();
    const touch = (id: Value | undefined, index: number) => {
      const parent = id?.t === 'String' ? store.records.get(id.v) : undefined;
      if (id?.t !== 'String' || !parent || parent.deleted) return;
      touched.set(id.v, [...(touched.get(id.v) ?? []), index]);
    };
    for (const c of changes) {
      const was = c.before?.get(link.lookup)?.value;
      const is = c.after?.get(link.lookup)?.value;
      if (!c.before || !c.after || text(ctx, was) !== text(ctx, is)) {
        touch(was, c.index);
        if (text(ctx, was) !== text(ctx, is)) touch(is, c.index);
      } else if ([...link.reads].some((name) => readAt(ctx, store, baseline, d, c.before!, name) !== read(ctx, d, c.after!, name))) {
        touch(is, c.index);
      }
    }
    if (!touched.size) continue;
    for (const [id, refused] of save(link.parent, [...touched.keys()])) {
      for (const index of touched.get(id) ?? []) if (!errors.has(index)) errors.set(index, refused);
    }
  }
  return errors;
}

/** A field of a row as it read before the DML: its own roll-ups and formulas are computed over the records of then. */
function readAt(ctx: NativeContext, store: OrgStore, baseline: Mark, d: SObjectDescribe, fields: StoredFields, name: string): string | null {
  return asOf(store, baseline, () => read(ctx, d, fields, name));
}

/** Runs `compute` over the store's records as they were at a mark. */
const asOf = atMark;

const rollups = new WeakMap<SObjectDescribe, FieldDescribe[]>();

/** An object's roll-up fields, worked out once: every save of a record with triggers asks. */
function rollupFields(d: SObjectDescribe): FieldDescribe[] {
  let found = rollups.get(d);
  if (!found) rollups.set(d, (found = d.fields.filter((f) => f.rollup)));
  return found;
}

/**
 * Gives a trigger's records their roll-up values, as they were at `state` or as they are now: in a parent save
 * Trigger.old has the values before the child's DML and Trigger.new the values now, and a record that is being
 * inserted has those of no children (case dml/150). A roll-up has no stored value, so a trigger would read null.
 */
export function showRollups(ctx: NativeContext, store: OrgStore, d: SObjectDescribe, records: ApexObject[] | null, state?: Mark | 'no children'): void {
  if (!rollupFields(d).length || !records?.length) return;
  const show = () => {
    for (const r of records) {
      const s = sobjectOf(r)!;
      const id = s.fields.get('id')?.value;
      for (const f of rollupFields(d)) {
        const value = state === 'no children' || id?.t !== 'String' ? emptyRollupValue(f) : rollupValue(ctx, id.v, f, (c, cf) => fieldValue(ctx, storedSource(ctx, c), cf, 0));
        s.fields.set(f.name.toLowerCase(), { name: f.name, value });
      }
    }
  };
  // The store goes to the mark and back once for all the records.
  if (state && state !== 'no children') asOf(store, state, show);
  else show();
}

/** A record's fields as they are stored: without the roll-up values its trigger records were given. */
export function withoutRollups(d: SObjectDescribe, fields: StoredFields): StoredFields {
  if (!rollupFields(d).length) return fields;
  const out: StoredFields = new Map(fields);
  for (const f of rollupFields(d)) out.delete(f.name.toLowerCase());
  return out;
}

/**
 * A parent whose save was refused keeps the roll-up values it had before the child's DML (`state`), while the other
 * parents of that save go on to save theirs (case dml/151: the grandparent's total leaves the refused parent's kids out).
 */
export function holdRollups(store: OrgStore, id: string, state: Mark): void {
  (store.heldRollups ??= new Map()).set(id, state);
}

/** Runs a save of parents; the roll-ups it held are let go when it ends, however it ends. */
export function releasingRollups<T>(store: OrgStore, save: () => T): T {
  const outer = store.heldRollups;
  store.heldRollups = new Map(outer);
  try {
    return save();
  } finally {
    store.heldRollups = outer;
  }
}
