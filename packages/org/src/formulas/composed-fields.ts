// The fields a row holds no value of, which the org composes when it is read: a person's Name, EmailMessage.Name (cases dml/312), EmailTemplate.FolderName (cases messaging/100, tests/Tst_Q90Folder) and compound addresses (case sobjects/113). What a formula reads of one is narrower (cases metadata/033, 034, formulaeval/034).

import { NotImplementedError, findField, string, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import { ADDRESS_PARTS, addressOf } from '@napex/apex-values';
import { gapOfHeld, rowsNamed, type StoredRecord } from '../records/index.ts';
import type { FormulaHost } from './formula-host.ts';

const PERSONAL_FOLDER = 'My Personal Email Templates';
const ORG_FOLDER = { classic: 'Unfiled Public Classic Email Templates', lightning: 'Public Email Templates' };
const NAME_HIDDEN_FROM_FORMULAS: ReadonlySet<string> = new Set(['Contact', 'Lead', 'User']);

type Fields = StoredRecord['fields'];

const isPersonName = (d: SObjectDescribe, fields: Fields, f: FieldDescribe): boolean => !!f.nameField && f.name === 'Name' && !!findField(d, 'LastName') && !fields.has('name');
const isEmailName = (d: SObjectDescribe, f: FieldDescribe): boolean => d.name === 'EmailMessage' && f.name === 'Name';
const isFolderName = (d: SObjectDescribe, fields: Fields, f: FieldDescribe): boolean => d.name === 'EmailTemplate' && f.name === 'FolderName' && !fields.has('foldername');

export function composedValue(host: FormulaHost, r: StoredRecord, f: FieldDescribe): Value | undefined {
  if (isPersonName(r.describe, r.fields, f)) return personName(host, r);
  if (isEmailName(r.describe, f)) return emailName(r);
  if (isFolderName(r.describe, r.fields, f)) return folderName(host, r);
  return f.type === 'address' ? compoundAddress(host, r.describe, r.fields, f) : undefined;
}

export function unrecordedInFormulas(d: SObjectDescribe, fields: Fields, f: FieldDescribe): boolean {
  if (isPersonName(d, fields, f)) return !hiddenName(d, f);
  return isEmailName(d, f) || isFolderName(d, fields, f);
}

export const hiddenName = (d: SObjectDescribe, f: FieldDescribe): boolean => f.name === 'Name' && NAME_HIDDEN_FROM_FORMULAS.has(d.name);

export const refusedInFormulas = (d: SObjectDescribe, f: FieldDescribe): boolean => f.name === 'IsDeleted' || hiddenName(d, f);

function personName(host: FormulaHost, r: StoredRecord): Value {
  const part = (n: string) => r.fields.get(n)?.value;
  const unrecorded = ['MiddleName', 'Suffix'].find((n) => part(n.toLowerCase())?.t === 'String');
  if (unrecorded) throw new NotImplementedError(`the Name of a ${r.describe.name} with a ${unrecorded}`, host.loc);
  const parts = [part('firstname'), part('lastname')].filter((v): v is Extract<Value, { t: 'String' }> => v?.t === 'String' && v.v !== '');
  return parts.length ? string(parts.map((p) => p.v).join(' ')) : null;
}

function emailName(r: StoredRecord): Value {
  const subject = r.fields.get('subject')?.value ?? null;
  return subject?.t === 'String' && subject.v !== '' ? subject : string('[No subject]');
}

function folderName(host: FormulaHost, r: StoredRecord): Value | undefined {
  const folder = r.fields.get('folderid')?.value;
  if (folder?.t !== 'String') return undefined;
  if (folder.v.startsWith('005')) return string(PERSONAL_FOLDER);
  if (folder.v.startsWith('00D')) return string(r.fields.get('uitype')?.value?.v === 'SFX' ? ORG_FOLDER.lightning : ORG_FOLDER.classic);
  return rowsNamed(host.run, 'Folder').find((row) => row.id === folder.v)?.fields.get('name')?.value;
}

export function reachesParent(r: StoredRecord, lookup: FieldDescribe, parent: StoredRecord): boolean {
  return !(r.describe.name === 'EmailTemplate' && lookup.name === 'FolderId' && parent.describe.name !== 'Folder');
}

export function compoundAddress(host: FormulaHost, d: SObjectDescribe, fields: Fields, f: FieldDescribe): Value {
  const prefix = f.name.replace(/Address$/i, '');
  const read = (part: string) => {
    const name = findField(d, prefix + part)?.name;
    return name === undefined || name === f.name ? null : (fields.get(name.toLowerCase())?.value ?? null);
  };
  const composed = addressOf(host.run.host, Object.fromEntries(ADDRESS_PARTS.map((part) => [part, read(part)])) as Parameters<typeof addressOf>[1]);
  const unheld = composed === null ? gapOfHeld(d.name, f.name, fields.get(f.name.toLowerCase())?.value) : undefined;
  if (unheld) throw new NotImplementedError(unheld, host.loc);
  return composed;
}
