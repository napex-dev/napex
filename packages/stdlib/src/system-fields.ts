// What the org store fills alike on every object from the describe alone: audit fields, unset checkboxes, picklist and owner defaults, a number's decimal places (docs/explanation/design/saves.md).

import { Decimal, boolean, decimal, findField, string, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { padToScale } from './number-scale.ts';
import { trimToStored } from './stored-precision.ts';
import type { StoredFields } from './record-store.ts';

/** Who and when a save is: the running user (the `runAs` user inside `runAs`) and the time it happens. */
export interface SavedBy {
  user: string;
  now: Value;
  insert: boolean;
}

/** Whether the describe says the org fills the field when a record is created: a default is set on create, or it is a checkbox (false when unset). */
export function filledOnCreate(f: FieldDescribe): boolean {
  return !!f.defaultedOnCreate || f.type === 'boolean';
}

/** The value the describe alone gives a field a record is created without: a checkbox's, a picklist's flagged default, the owner (the running user). */
export function describeDefault(f: FieldDescribe, user: string): Value | undefined {
  if (f.type === 'boolean') return boolean(f.defaultValue === true);
  if (f.type === 'reference' && f.name === 'OwnerId') return string(user);
  if (f.type === 'picklist') {
    const flagged = f.picklist?.find((p) => p.default)?.value;
    return flagged === undefined ? undefined : string(flagged);
  }
  return undefined;
}

/** A text or number field's literal default (`'standard'`, `5`), from the describe or from a source field's default formula; a real formula is left to its own gap. */
export function literalDefault(f: FieldDescribe): Value | undefined {
  const raw = f.defaultValue ?? f.defaultValueFormula;
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw === 'number') return decimal(Decimal.parse(String(raw)));
  if (typeof raw !== 'string') return undefined;
  if (f.defaultValue !== undefined) return string(raw);
  const text = raw.trim();
  const quoted = /^'(.*)'$/s.exec(text);
  if (quoted && !/(^|[^\\])'/.test(quoted[1]!.replace(/\\'/g, ''))) return string(quoted[1]!.replace(/\\'/g, "'"));
  if (/^-?\d+(\.\d+)?$/.test(text)) return decimal(Decimal.parse(text));
  return undefined;
}

/** Gives the fields a new record does not set their describe defaults, in place; a checkbox set to null is false. A field set to null stays null (case dml/309). */
export function fillDescribeDefaults(d: SObjectDescribe, fields: StoredFields, user: string, keepNullCheckboxes = false): void {
  for (const { f, key, value } of defaultsOf(d)) {
    const held = fields.get(key);
    if (value === undefined) {
      if (!held?.value) fields.set(key, { name: f.name, value: string(user) });
    } else if (!held) {
      fields.set(key, { name: f.name, value });
    } else if (f.type === 'boolean' && held.value === null && !keepNullCheckboxes) {
      held.value = boolean(false);
    }
  }
}

interface Default {
  f: FieldDescribe;
  key: string;
  /** What the field gets; undefined for the owner, which is the running user. */
  value: Value | undefined;
}
const DEFAULTS = new WeakMap<SObjectDescribe, Default[]>();

/** The fields of an object that have a describe default, worked out once. */
function defaultsOf(d: SObjectDescribe): Default[] {
  let out = DEFAULTS.get(d);
  if (!out) {
    out = d.fields.flatMap((f): Default[] => {
      const key = f.name.toLowerCase();
      if (f.name === 'OwnerId' && f.type === 'reference') return [{ f, key, value: undefined }];
      const value = f.type === 'boolean' || f.type === 'picklist' ? describeDefault(f, '') : f.formula || f.calculated || f.autoNumber ? undefined : literalDefault(f);
      return value === undefined ? [] : [{ f, key, value }];
    });
    DEFAULTS.set(d, out);
  }
  return out;
}

/** The timestamps and the running user as CreatedBy on insert and LastModifiedBy on every save. */
function stampAudit(d: SObjectDescribe, fields: StoredFields, { user, now, insert }: SavedBy): void {
  for (const name of insert ? ['CreatedDate', 'LastModifiedDate', 'SystemModstamp'] : ['LastModifiedDate', 'SystemModstamp']) {
    const f = findField(d, name);
    if (f?.type === 'datetime') fields.set(f.name.toLowerCase(), { name: f.name, value: now });
  }
  for (const name of insert ? ['CreatedById', 'LastModifiedById'] : ['LastModifiedById']) {
    const f = findField(d, name);
    if (f?.type === 'reference') fields.set(f.name.toLowerCase(), { name: f.name, value: string(user) });
  }
}

/** The field types whose blank text is stored as null (case dml/270); multipicklist and combobox are not recorded. */
const BLANK_IS_NULL = new Set(['string', 'textarea', 'url', 'phone', 'email', 'picklist']);

/** A text value that is empty or only whitespace is stored as null, whatever the record held in memory (case dml/270). */
function blankToNull(d: SObjectDescribe, fields: StoredFields): void {
  for (const [key, slot] of fields) {
    const v = slot.value;
    if (v?.t !== 'String' || v.v.trim() !== '') continue;
    const f = findField(d, slot.name);
    if (f && BLANK_IS_NULL.has(f.type)) fields.set(key, { name: slot.name, value: null });
  }
}

/** Applies every describe-based system field to a record being saved, in place: blank text as null, decimal places, audit fields, and on insert the describe defaults. */
export function fillSystemFields(d: SObjectDescribe, fields: StoredFields, by: SavedBy): void {
  blankToNull(d, fields);
  padToScale(d, fields);
  stampAudit(d, fields, by);
  if (by.insert) fillDescribeDefaults(d, fields, by.user);
  trimToStored(d, fields);
}
