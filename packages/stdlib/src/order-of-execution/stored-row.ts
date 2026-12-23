// The row a save works on, as the platform layer and the save checks see it: its stored values by field name, what a save of one row carries, and what a stored row is built from.

import { findField, lowerName, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import type { OrgStore } from '../org-store.ts';

/** A row's stored values by lowercase field name. */
export type StoredFields = Map<string, { name: string; value: Value }>;

/** Stores a field's value in a row under the spelling its describe gives the name (a field the describe lacks is a mistake of the caller). */
export function putField(fields: StoredFields, describe: SObjectDescribe, name: string, value: Value): void {
  fields.set(name.toLowerCase(), { name: findField(describe, name)!.name, value });
}

/** A stored String field of a row or of a stored record: null when the field is unset, null or no String. */
export function stringField(source: StoredFields | { fields: StoredFields }, name: string): string | null {
  const fields = source instanceof Map ? source : source.fields;
  const v = fields.get(lowerName(name))?.value;
  return v?.t === 'String' ? v.v : null;
}

/** What a save of one row carries: the run, its records, the row's describe, and whether the row is new. A rule sees it. */
export interface DeriveContext {
  ctx: NativeContext;
  store: OrgStore;
  describe: SObjectDescribe;
  insert: boolean;
  /** The lowercase names of the fields the saved record itself sets: the rest of `fields` is what the row held before. */
  set: ReadonlySet<string>;
}

/** What the stored row is built from: the run, the records, and a way to make the Id of a row it creates. */
export interface FillContext extends DeriveContext {
  /** The Id of the row being saved. */
  id: string;
  /** The time of the save: the one the store stamps the row with. */
  now: Value;
  /** A new Id for a row of this object. */
  makeId: (d: SObjectDescribe) => string;
}
