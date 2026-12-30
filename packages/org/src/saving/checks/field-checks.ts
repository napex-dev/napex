// The checks the org makes of the values a record sets (cases dml/019, 020, 135, triggers/049, tests/Tst_S88Lookups): a text too long for its field, a lookup to an object it may not point to, a lookup or owner to a record that is not there or deleted, an owner changed to an inactive user, a master that is deleted, a null checkbox.

import type { CheckedOrg } from './checked.ts';
import { Decimal, NotImplementedError, findField, isId18, type FieldDescribe, type SObjectDescribe, type SObjectState, type Value } from '@napex/apex-model';
import { setScale } from '@napex/apex-values';
import type { RowError } from '../order-of-execution/types.ts';
import { STANDARD_PRICEBOOK_ID, entityId, isCustomObject, type StoredRecord } from '../../records/index.ts';

const TEXT = new Set(['string', 'textarea', 'email', 'phone', 'url', 'picklist', 'multipicklist', 'combobox', 'encryptedstring']);

export function truncateText(s: SObjectState): void {
  for (const slot of s.fields.values()) {
    const f = findField(s.describe, slot.name)!;
    const v = slot.value;
    if (v?.t === 'String' && f.length !== undefined && TEXT.has(f.type) && v.v.length > f.length) slot.value = { ...v, v: v.v.slice(0, f.length) };
  }
}

const tooLong = (f: FieldDescribe, value: string): RowError => ({ code: 'STRING_TOO_LONG', message: `${f.label ?? f.name}: data value too large: ${value} (max length=${f.length})`, fields: [f.name] });

const UNBOUNDED = new Set(['FieldPermissions.Field']);

export function givenTooLong(s: SObjectState): RowError | null {
  for (const slot of s.fields.values()) {
    const f = findField(s.describe, slot.name)!;
    const v = slot.value;
    if (v?.t !== 'String' || f.length === undefined || !TEXT.has(f.type) || UNBOUNDED.has(`${s.describe.name}.${f.name}`)) continue;
    const trimmed = v.v.trim();
    if (trimmed.length > f.length) return tooLong(f, trimmed);
  }
  return null;
}

function sameNumber(given: Value | undefined, held: Value): boolean {
  if (given?.t !== 'Decimal' || held?.t !== 'Decimal') return false;
  const [a, b] = Decimal.align(given.v, held.v);
  return a === b;
}

export function fieldErrors(org: CheckedOrg, s: SObjectState, given?: SObjectState, prior?: StoredRecord): RowError | null {
  for (const slot of s.fields.values()) {
    const f = findField(s.describe, slot.name)!;
    const v = slot.value;
    if (v === null && f.type === 'boolean') return { code: 'INVALID_TYPE_ON_FIELD_IN_RECORD', message: `${f.label ?? f.name}: value not of required type: `, fields: [f.name] };
    const outside = sameNumber(given?.fields.get(slot.name.toLowerCase())?.value, v) ? null : outOfRange(org, f, v);
    if (outside) return outside;
    if (v?.t !== 'String') continue;
    if (f.type === 'time') throw new NotImplementedError(`a save of the text '${v.v}' that a flow wrote to the Time field ${f.name}`, org.loc);
    if (f.length !== undefined && TEXT.has(f.type) && v.v.length > f.length && !UNBOUNDED.has(`${s.describe.name}.${f.name}`)) return tooLong(f, v.v);
    if (f.type === 'reference' && v.v !== '' && !shapedAsId(v.v)) return { code: 'MALFORMED_ID', message: `${f.label ?? f.name}: id value of incorrect type: ${v.v}`, fields: [f.name] };
    if (f.type === 'reference' && !pointsTo(org, f, v.v)) return { code: 'FIELD_INTEGRITY_EXCEPTION', message: `${f.label ?? f.name}: id value of incorrect type: ${v.v}`, fields: [f.name] };
    const missing = missingTarget(org, s, f, v.v, prior);
    if (missing) return missing;
    if (f.cascadeDelete && org.records.get(v.v)?.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  }
  return null;
}

const shapedAsId = (text: string): boolean => /^[0-9A-Za-z]{15}$/.test(text) || isId18(text);

const NUMBER = new Set(['double', 'currency', 'percent']);

function outOfRange(org: CheckedOrg, f: FieldDescribe, v: Value): RowError | null {
  if (!f.precision || !NUMBER.has(f.type) || (v?.t !== 'Decimal' && v?.t !== 'Integer' && v?.t !== 'Long')) return null;
  const given = v.t === 'Decimal' ? v.v : Decimal.fromInt(v.v);
  const scale = f.scale ?? 0;
  const digits = f.precision - scale;
  const rounded = setScale(given, scale, 'HALF_UP');
  const size = rounded.unscaled < 0n ? -rounded.unscaled : rounded.unscaled;
  if (size < 10n ** BigInt(f.precision)) return null;
  return { code: 'NUMBER_OUTSIDE_VALID_RANGE', message: `${f.label ?? f.name}: value outside of valid range on numeric field: the number ${unpadded(org.textOf(v), given.scale === scale)} is too large; please enter a value with no more than ${digits} digits and ${scale} decimal places`, fields: [f.name] };
}

const unpadded = (text: string, padded: boolean): string => (padded && text.includes('.') ? text.replace(/\.?0+$/, '') : text);

const ACCESS_REFUSED = new Set(['Account', 'Contact', 'Opportunity', 'Campaign', 'Case']);
const KEY_REFUSED = new Set(['User', 'Lead', 'Pricebook2', 'Group']);

function missingTarget(org: CheckedOrg, s: SObjectState, f: FieldDescribe, id: string, prior: StoredRecord | undefined): RowError | null {
  if (f.type !== 'reference') return null;
  const targets = f.referenceTo ?? [];
  const owner = f.name.toLowerCase() === 'ownerid';
  const target = targets.find((name) => org.sobject(name)?.keyPrefix === id.slice(0, 3));
  const row = org.records.get(id);
  if (!row && (org.orgHolds(id) || madeByThePlatform(org, s.describe, id))) return null;
  if (!row && !targets.length) throw new NotImplementedError(`lookup ${f.name}, whose targets the schema does not list, set to a record that is not there`, org.loc);
  if (!row) return notThere(org, f, target, !owner && targets.length === 1, id);
  if (row.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  return owner && row.fields.get('isactive')?.value?.v === false ? inactiveOwner(org, s.describe, id, prior) : null;
}

const INACTIVE_OWNER_RECORDED = new Set(['Account', 'Campaign', 'Case', 'Contact', 'Contract', 'Event', 'Lead', 'Opportunity', 'Order', 'Task']);

function inactiveOwner(org: CheckedOrg, d: SObjectDescribe, id: string, prior: StoredRecord | undefined): RowError | null {
  const custom = isCustomObject(d);
  if (!custom && !INACTIVE_OWNER_RECORDED.has(d.name)) throw new NotImplementedError(`an inactive user as owner of ${d.name}`, org.loc);
  const held = prior?.fields.get('ownerid')?.value;
  if (held?.v === id) return null;
  const object = custom ? entityId(d.name) : (d.label ?? d.name).toLowerCase();
  const asOwner = prior && d.name === 'Lead' ? '' : ` as owner of ${object}`;
  return { code: 'INACTIVE_OWNER_OR_USER', message: `operation performed with inactive user [${id.slice(0, 15)}]${asOwner}`, fields: [] };
}

const madeByThePlatform = (org: CheckedOrg, holder: SObjectDescribe, id: string): boolean =>
  id === org.userId() || id === STANDARD_PRICEBOOK_ID || (holder.recordTypes ?? []).some((r) => r.id?.slice(0, 15) === id.slice(0, 15));

function notThere(org: CheckedOrg, f: FieldDescribe, target: string | undefined, only: boolean, id: string): RowError {
  if (only && target === 'UserRole') return { code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: 'insufficient access rights on cross-reference id', fields: [] };
  if (only && target && ACCESS_REFUSED.has(target)) return { code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: `insufficient access rights on cross-reference id: ${id.slice(0, 15)}`, fields: [] };
  if (target && (KEY_REFUSED.has(target) || ACCESS_REFUSED.has(target) || target.endsWith('__c'))) return { code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id', fields: [] };
  throw new NotImplementedError(`lookup ${f.name} set to a ${target ?? f.referenceTo!.join(' or ')} record that is not there`, org.loc);
}

function pointsTo(org: CheckedOrg, f: FieldDescribe, id: string): boolean {
  if (!isId18(id)) throw new NotImplementedError(`lookup ${f.name} set to '${id}', which is no 18-character Id`, org.loc);
  if (!f.referenceTo?.length) return true;
  const prefixes = f.referenceTo.map((name) => org.sobject(name)?.keyPrefix);
  if (prefixes.some((p) => p === undefined)) return true;
  return prefixes.includes(id.slice(0, 3));
}
