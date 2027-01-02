// What Datacloud.FindDuplicates finds: the records of a call that may be checked, and what each one's duplicate rules find (case soql/247).

import { ApexException, NotImplementedError, type DuplicateRule, type SObjectDescribe, type SObjectState, type SourceLoc, type Value } from '@napex/apex-model';
import { rowsNamed, type StoredFields } from '../../records/index.ts';
import { checkedOrg } from '../checks/checked-org.ts';
import type { DuplicateFound } from '../order-of-execution/types.ts';
import type { SaveHost } from '../save-host.ts';
import { found, leavesOut } from './duplicate-rules.ts';
import { standardContactMatches } from './standard-contact-match.ts';

export interface Checked {
  describe: SObjectDescribe;
  fields: StoredFields;
  id: string | null;
  gone?: true;
}

const refused = (message: string) => new ApexException('System.HandledException', message);

const STANDARD_CONTACT_RULE = 'Standard_Contact_Duplicate_Rule';

const BATCH = 50;
const overBatch = () => refused('The number of records to check is greater than the permitted batch size.');

const standardApplies = (host: SaveHost, describe: SObjectDescribe): boolean =>
  describe.name === 'Contact' && hasActiveRuleRow(host, 'Contact', STANDARD_CONTACT_RULE) && !describe.duplicateRules?.some((r) => r.name === STANDARD_CONTACT_RULE);

function rulesOf(host: SaveHost, describe: SObjectDescribe, byId = false): readonly DuplicateRule[] {
  const rules = describe.duplicateRules;
  if (!rules?.length) {
    if (describe.name.endsWith('__c') && byId) throw new NotImplementedError(`findDuplicatesByIds of a ${describe.name} Id no record has`, host.loc);
    if (hasActiveRuleRow(host, describe.name)) throw new NotImplementedError(`matching with the standard duplicate rule of ${describe.name}`, host.loc);
    throw refused(`No duplicate rules are defined for the ${describe.name} object.`);
  }
  return [...rules].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

const hasActiveRuleRow = (host: SaveHost, object: string, name?: string): boolean =>
  rowsNamed(host.run, 'DuplicateRule').some((r) => {
    const of = r.fields.get('sobjecttype')?.value;
    const active = r.fields.get('isactive')?.value;
    const developerName = r.fields.get('developername')?.value;
    return of?.t === 'String' && of.v === object && active?.t === 'Boolean' && active.v === true && (!name || (developerName?.t === 'String' && developerName.v === name));
  });

function standardFinding(host: SaveHost, record: Checked): DuplicateFound {
  const ids = record.gone ? [] : standardContactMatches(checkedOrg(host, host.run.store), record.fields, record.id);
  const matches = [{ rule: 'Standard_Contact_Match_Rule_v1_1', entityType: 'Contact', ids, standard: true as const }];
  return { rule: STANDARD_CONTACT_RULE, entityType: 'Contact', allowSave: ids.length > 0, message: ids.length ? 'Duplicate Alert' : null, matches, listed: true };
}

const checkOf = (host: SaveHost, record: Checked) => ({ org: checkedOrg(host, host.run.store), describe: record.describe, insert: true, set: new Set(record.fields.keys()), fields: record.fields, id: record.id, sameCall: new Set<string>() });

function findingsFor(host: SaveHost, record: Checked): DuplicateFound[] {
  const standard = standardApplies(host, record.describe) ? standardFinding(host, record) : undefined;
  const rules = standard && !record.describe.duplicateRules?.length ? [] : rulesOf(host, record.describe, record.gone);
  const listed = rules.filter((rule) => !leavesOut(checkOf(host, record), rule)).map((rule) => findingOf(host, record, rule));
  if (standard && listed.length) throw new NotImplementedError("the order of Contact's standard duplicate rule among the source's", host.loc);
  return standard ? [standard] : listed;
}

function findingOf(host: SaveHost, record: Checked, rule: DuplicateRule): DuplicateFound {
  if (rule.onInsert !== 'Block') throw new NotImplementedError(`FindDuplicates with the duplicate rule ${rule.name}, whose action is ${rule.onInsert}`, host.loc);
  const matches = record.gone ? rule.matchRules.map((use) => ({ rule: use.name, entityType: use.object, ids: [] })) : found(checkOf(host, record), rule, true);
  const message = matches.some((m) => m.ids.length) ? (rule.alertText ?? '') : null;
  return { rule: rule.name, entityType: record.describe.name, allowSave: false, message, matches, listed: true };
}

export const findDuplicates = (host: SaveHost, records: readonly Checked[]): DuplicateFound[][] => records.map((record) => findingsFor(host, record));

export function givenToCheck(host: SaveHost, records: readonly (SObjectState | undefined)[]): Checked[] {
  if (!records.length) throw refused('The list of records to check is null or empty.');
  if (records.length > BATCH) throw overBatch();
  const checked = records.map((s) => {
    if (!s) throw new NotImplementedError('FindDuplicates of a list holding null', host.loc);
    const id = s.fields.get('id')?.value;
    return { describe: s.describe, fields: s.fields as StoredFields, id: id?.t === 'String' ? id.v : null };
  });
  if (checked.some((r) => r.describe.name !== checked[0]!.describe.name)) throw new NotImplementedError('FindDuplicates of records of several objects', host.loc);
  return checked;
}

export function storedToCheck(host: SaveHost, ids: readonly Value[], sobjectByKeyPrefix: (prefix: string) => SObjectDescribe | undefined): Checked[] {
  if (!ids.length) throw refused('The list of records to check is null or empty.');
  const distinct = [...new Map(ids.map((id) => [id?.t === 'String' ? id.v : id, id])).values()];
  if (distinct.length > BATCH) throw overBatch();
  const records = distinct.map((id): Checked => {
    if (id?.t !== 'String') throw new NotImplementedError('findDuplicatesByIds of a list holding null', host.loc);
    if (id.v.length !== 18) throw new ApexException('System.HandledException', `Invalid ID:${id.v}`);
    const held = host.run.store.records.get(id.v);
    if (held?.deleted) throw new NotImplementedError('findDuplicatesByIds of a deleted record', host.loc);
    if (held) return { describe: held.describe, fields: held.fields, id: held.id };
    const describe = sobjectByKeyPrefix(id.v.slice(0, 3));
    if (!describe) throw new NotImplementedError(`findDuplicatesByIds of the Id ${id.v}, whose key prefix the schema does not list`, host.loc, 'project-data');
    return { describe, fields: new Map(), id: id.v, gone: true };
  });
  const stored = records.filter((r) => !r.gone);
  return stored.length ? stored : records;
}

export function matchRecordQuery(entityType: string, id: string, listed: boolean, standard: boolean, loc: SourceLoc): string {
  if (standard) return `SELECT Email, Phone, MobilePhone, Title, Account.Name, Owner.Name, Id, Name FROM Contact WHERE Id = '${id}'`;
  if (listed && !entityType.endsWith('__c')) throw new NotImplementedError(`the fields of a ${entityType} record FindDuplicates matches`, loc);
  return `SELECT ${listed ? 'Name, ' : ''}Id FROM ${entityType} WHERE Id = '${id}'`;
}

export function dropLookups(record: SObjectState): void {
  for (const lookup of ['accountid', 'ownerid']) {
    record.fields.delete(lookup);
    record.queried?.delete(lookup);
  }
}
