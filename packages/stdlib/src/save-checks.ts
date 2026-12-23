// The save checks of a save attempt (docs/explanation/design/saves.md): what each check is given, and the order the recordings pin for them.

import type { NativeContext, SObjectDescribe } from '@napex/plugin-api';
import type { StoredFields } from './order-of-execution/stored-row.ts';
import type { RowError } from './order-of-execution/index.ts';
import { duplicateErrors } from './duplicate-rules.ts';
import type { OrgStore, StoredRecord } from './org-store.ts';
import type { SaveOptions } from './order-of-execution/types.ts';
import { requiredErrors } from './required-fields.ts';
import { uniqueErrors } from './unique-fields.ts';
import { validationErrors } from './validation-rules.ts';

/** One row of a save attempt, as a save check sees it. */
export interface SaveCheck {
  ctx: NativeContext;
  store: OrgStore;
  describe: SObjectDescribe;
  insert: boolean;
  /** The lowercase names of the fields the saved record itself sets. */
  set: ReadonlySet<string>;
  /** The record as it would be stored: what it held before, then what is set now, as its before triggers left it. */
  fields: StoredFields;
  /** The record as it was saved before; none for an insert. */
  prior?: StoredRecord;
  /** The record's Id; none for an insert. */
  id: string | null;
  /** The Ids of the rows this DML call has stored so far. */
  sameCall: ReadonlySet<string>;
  /** The rows this DML call has still to store, by Id: the fields each sets. */
  later?: ReadonlyMap<string, StoredFields>;
  /** The rows of this attempt that passed the checks and are stored after them: the unique check sees them as stored. */
  pending?: readonly PendingRow[];
  /** Filled by the unique check: the Ids of the later rows whose unique value a row was let take, because they give it up. */
  gaveUp?: Set<string>;
  /** The DMLOptions of the call (case dml/149). */
  options?: SaveOptions;
}

/** A row of this save attempt that passed the checks so far and is stored after them: what a later row's unique check sees of it. */
export interface PendingRow {
  /** The Id it is stored under: an insert is given its Id only when a row collides with it. */
  id: () => string;
  /** The record as it will be stored. */
  fields: StoredFields;
  /** An update replaces the stored record of this Id. */
  replaces?: string;
}

/**
 * The errors the validation rules, the required fields and the save path's own checks give a row: the custom validation
 * phase. A row that fails validation rules reports those and nothing else (case dml/143: a row that also lacks required
 * fields reports only the rule). `system` is the checks the save path made before this decision: field lengths, lookups and the like.
 */
export function customValidationErrors(at: SaveCheck, system: () => RowError | null): RowError[] {
  const rules = validationErrors(at);
  if (rules.length) return rules;
  const required = requiredErrors(at);
  if (required.length) return required;
  const refused = system();
  return refused ? [refused] : [];
}

/**
 * The errors the duplicate rules and the unique fields give a row: the duplicate rule phase. No recording sets a
 * duplicate rule or a unique field against another failed check: they come last, the unique field as the save itself would find it.
 */
export function duplicateRuleErrors(at: SaveCheck): RowError[] {
  const duplicates = duplicateErrors(at);
  return duplicates.length ? duplicates : uniqueErrors(at);
}
