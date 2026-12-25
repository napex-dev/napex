// Which fields the platform keeps unique, the key each value is indexed by and what a second holder is told (cases dml/139, 556).

import { NotImplementedError, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { StoredFields } from './stored-record.ts';
import type { FieldError } from './stored-row.ts';

export interface UniqueField {
  name: string;
  keyOf(fields: StoredFields): string | null;
  refusal(holder: () => string): FieldError;
}

interface Platform {
  caseSensitive?: true;
  scope?: string;
  code: string;
  message: string;
}

const USERNAME_TAKEN =
  "Duplicate Username.<br>The username already exists in this or another Salesforce organization. Usernames must be unique across all Salesforce organizations. To resolve, use a different username (it doesn't need to match the user's email address). ";
const NAME_TAKEN = 'This Developer Name already exists or has been previously used.  Please choose a different name.';

const PLATFORM: Record<string, Platform> = {
  'user.username': { code: 'DUPLICATE_USERNAME', message: USERNAME_TAKEN },
  'user.communitynickname': { caseSensitive: true, code: 'DUPLICATE_COMM_NICKNAME', message: 'Duplicate Nickname.<br>Another user has already selected this nickname.<br>Please select another.' },
  'user.federationidentifier': { caseSensitive: true, code: 'FIELD_INTEGRITY_EXCEPTION', message: 'This Federation ID is already in use. Use a different Federation ID.: SAML Federation ID' },
  'group.developername': { scope: 'type', code: 'DUPLICATE_DEVELOPER_NAME', message: NAME_TAKEN },
  'userrole.developername': { code: 'DUPLICATE_DEVELOPER_NAME', message: NAME_TAKEN },
  'permissionset.name': { code: 'DUPLICATE_DEVELOPER_NAME', message: 'The API name you entered is already in use. Enter a unique API name.' },
};

function valueKey(v: Value, caseSensitive: boolean): string | null {
  if (v === null) return null;
  switch (v.t) {
    case 'String':
      return v.v === '' ? null : caseSensitive ? v.v : v.v.toLowerCase();
    case 'Decimal':
      return String(v.v.toNumber());
    case 'Integer':
    case 'Long':
    case 'Double':
      return String(Number(v.v));
    default:
      return null;
  }
}

function uniqueField(d: SObjectDescribe, f: FieldDescribe): UniqueField | undefined {
  const name = f.name.toLowerCase();
  const platform = PLATFORM[`${d.name.toLowerCase()}.${name}`];
  const custom = !!f.unique && !!f.custom;
  if (!platform && !custom && !(f.unique && f.createable && f.type !== 'id')) return undefined;
  const caseSensitive = !!(platform?.caseSensitive ?? f.caseSensitive);
  return {
    name,
    keyOf(fields) {
      const key = valueKey(fields.get(name)?.value ?? null, caseSensitive);
      if (key === null || !platform?.scope) return key;
      return `${valueKey(fields.get(platform.scope)?.value ?? null, false)}\0${key}`;
    },
    refusal(holder) {
      if (platform) return { code: platform.code, message: platform.message, fields: [f.name] };
      if (!custom) throw new NotImplementedError(`a second ${d.name} with the same ${f.name}, which the platform keeps unique`);
      return { code: 'DUPLICATE_VALUE', message: `duplicate value found: ${f.name} duplicates value on record with id: ${holder()}`, fields: [] };
    },
  };
}

const FIELDS = new WeakMap<SObjectDescribe, readonly UniqueField[]>();

export function uniqueFieldsOf(d: SObjectDescribe): readonly UniqueField[] {
  let out = FIELDS.get(d);
  if (!out) FIELDS.set(d, (out = d.fields.flatMap((f) => uniqueField(d, f) ?? [])));
  return out;
}

export const indexEntry = (object: string, field: string, key: string): string => `${object.toLowerCase()}\0${field}\0${key}`;

export function indexEntries(d: SObjectDescribe, fields: StoredFields): string[] {
  const out: string[] = [];
  for (const f of uniqueFieldsOf(d)) {
    const key = f.keyOf(fields);
    if (key !== null) out.push(indexEntry(d.name, f.name, key));
  }
  return out;
}
