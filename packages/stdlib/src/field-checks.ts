// The checks the org makes of the values a record sets (cases dml/019, 020, 135, triggers/049): a text too long for its field, a lookup to an object it may not point to, a lookup or owner to a record that is not there, deleted or inactive, a master that is deleted, a null checkbox.

import { NotImplementedError, findField, isId18, type FieldDescribe, type NativeContext, type SObjectState } from '@napex/plugin-api';
import type { RowError } from './order-of-execution/index.ts';
import { orgStore } from './org-store.ts';

const TEXT = new Set(['string', 'textarea', 'email', 'phone', 'url', 'picklist', 'multipicklist', 'combobox', 'encryptedstring']);

/** DmlOptions.allowFieldTruncation: a text longer than its field is cut to the field's length, in place on the saved copy (case dml/267). */
export function truncateText(s: SObjectState): void {
  for (const slot of s.fields.values()) {
    const f = findField(s.describe, slot.name)!;
    const v = slot.value;
    if (v?.t === 'String' && f.length !== undefined && TEXT.has(f.type) && v.v.length > f.length) slot.value = { ...v, v: v.v.slice(0, f.length) };
  }
}

/** A value too long for its field, or a lookup to the wrong object, among the fields a record sets. */
export function fieldErrors(ctx: NativeContext, s: SObjectState): RowError | null {
  for (const slot of s.fields.values()) {
    const f = findField(s.describe, slot.name)!;
    const v = slot.value;
    // A checkbox is never null: one set to null refuses the insert or update (case triggers/049).
    if (v === null && f.type === 'boolean') return { code: 'INVALID_TYPE_ON_FIELD_IN_RECORD', message: `${f.label ?? f.name}: value not of required type: `, fields: [f.name] };
    if (v?.t !== 'String') continue;
    if (f.length !== undefined && TEXT.has(f.type) && v.v.length > f.length) {
      return { code: 'STRING_TOO_LONG', message: `${f.label ?? f.name}: data value too large: ${v.v} (max length=${f.length})`, fields: [f.name] };
    }
    // A record type Id whose last three characters do not follow from the rest is malformed (case dml/442); other lookups are unrecorded.
    if (f.type === 'reference' && f.name === 'RecordTypeId' && /^[0-9A-Za-z]{18}$/.test(v.v) && !isId18(v.v)) return { code: 'MALFORMED_ID', message: `${f.label ?? f.name}: id value of incorrect type: ${v.v}`, fields: [f.name] };
    if (f.type === 'reference' && !pointsTo(ctx, f, v.v)) return { code: 'FIELD_INTEGRITY_EXCEPTION', message: `${f.label ?? f.name}: id value of incorrect type: ${v.v}`, fields: [f.name] };
    const missing = missingTarget(ctx, s, f, v.v);
    if (missing) return missing;
    // A master-detail child of a deleted master (case dml/135).
    if (f.cascadeDelete && orgStore(ctx).records.get(v.v)?.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  }
  return null;
}

/** The standard objects whose rows only a save makes, so a row the store lacks is a record that does not exist. */
const BUSINESS_OBJECTS = new Set(['Account', 'Contact', 'Opportunity', 'User']);
/** Targets the org answers with a missing-access refusal instead (it cannot tell a record it may not see from one that is not there). */
const SHARED_TARGETS = new Set(['Account', 'Contact', 'Opportunity']);

/**
 * A lookup or owner to a record that does not exist, is deleted, or an inactive user (cases tests/Tst_LookupExists, Tst_OwnerValidation).
 * Only targets whose rows a run holds in full are checked: a setup object's rows (profiles, record types) may be lazy.
 */
function missingTarget(ctx: NativeContext, s: SObjectState, f: FieldDescribe, id: string): RowError | null {
  const targets = f.referenceTo ?? [];
  const checked = (name: string): boolean => BUSINESS_OBJECTS.has(name) || (name.endsWith('__c') && !!safeDescribe(ctx, name));
  const owner = f.name.toLowerCase() === 'ownerid';
  const prefixOf = (name: string): string | undefined => safeDescribe(ctx, name)?.keyPrefix;
  const target = targets.find((name) => prefixOf(name) === id.slice(0, 3));
  if (!owner && (!target || !checked(target))) return null;
  if (owner && id.slice(0, 3) !== '005') return null;
  const row = orgStore(ctx).records.get(id);
  if (!row && ctx.orgHolds(id)) return null;
  if (!row) {
    // A single-target lookup to a shared object reports the access it lacks, with the Id of 15 characters; the rest (owners, polymorphic and custom targets) the key.
    if (!owner && targets.length === 1 && SHARED_TARGETS.has(targets[0]!)) {
      return { code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: `insufficient access rights on cross-reference id: ${id.slice(0, 15)}`, fields: [] };
    }
    return { code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id', fields: [] };
  }
  if (row.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  if (owner && row.fields.get('isactive')?.value?.v === false) {
    return { code: 'INACTIVE_OWNER_OR_USER', message: `operation performed with inactive user [${id.slice(0, 15)}] as owner of ${(s.describe.label ?? s.describe.name).toLowerCase()}`, fields: [] };
  }
  return null;
}

function safeDescribe(ctx: NativeContext, name: string) {
  try {
    return ctx.sobject(name);
  } catch {
    return undefined;
  }
}

/** Whether an Id is of one of the objects a lookup may point to (case dml/020). */
function pointsTo(ctx: NativeContext, f: FieldDescribe, id: string): boolean {
  if (!isId18(id)) throw new NotImplementedError(`lookup ${f.name} set to '${id}', which is no 18-character Id`, ctx.loc);
  // A hidden field the schema lists without its targets (Case.BusinessHoursId) cannot be told from a match.
  if (!f.referenceTo?.length) return true;
  // An owner is a user or a queue; a group's is the organization (cases tests/Tst_OwnerValidation, Tst_SetupRows).
  if (f.name.toLowerCase() === 'ownerid') return ['005', '00G', '00D'].includes(id.slice(0, 3));
  // A target the mirror lists but has no describe for (OwnerId's Group) cannot be told from a match.
  const prefixes = (f.referenceTo ?? []).map((name) => {
    try {
      return ctx.sobject(name)?.keyPrefix;
    } catch {
      return undefined;
    }
  });
  if (prefixes.some((p) => p === undefined)) return true;
  return prefixes.includes(id.slice(0, 3));
}
