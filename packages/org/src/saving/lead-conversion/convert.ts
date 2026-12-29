// Lead conversion (cases dml/342, 354, 355, tests/Tst_S88Convert): what refuses a lead, the saves a conversion makes, and a list converted in bulk, then each lead by itself after a refusal (cases tests/Tst_RefusedConvert*).

import { ApexException, NotImplementedError, boolean, dateValue, nowMs, string, temporalOf, type ApexObject, type SObjectDescribe, type Value, stringIn } from '@napex/apex-model';
import { countDml, rowsNamed, runningUserId, undoPoint, type StoredRecord } from '../../records/index.ts';
import { historyEvent } from '../order-of-execution/field-history.ts';
import { record } from '../order-of-execution/rows.ts';
import { save, withoutDuplicateRules } from '../order-of-execution/save.ts';
import type { DmlRow, RowError, RowResult } from '../order-of-execution/types.ts';
import type { SaveHost } from '../save-host.ts';
import { ACCOUNT_FROM_LEAD, CONTACT_FROM_LEAD, fillEmpty, keepCloseDateGap, made, opportunityFor, type LeadRequest, type Slots } from './converted-records.ts';

export interface Converted {
  leadId: string | null;
  accountId: string | null;
  contactId: string | null;
  opportunityId: string | null;
  errors: RowError[];
}

const messageDate = (v: Value | undefined): string => {
  const t = v ? temporalOf(v) : undefined;
  const d = t ? new Date(t.key * 86_400_000) : undefined;
  return d ? `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${d.getUTCFullYear()}` : '';
};

interface Ready {
  c: LeadRequest;
  lead: StoredRecord;
  status: string;
}

const refusal = (c: LeadRequest, e: RowError): Converted => ({ leadId: c.leadId, accountId: null, contactId: null, opportunityId: null, errors: [e] });

function readied(host: SaveHost, c: LeadRequest): Ready | Converted {
  const refused = (code: string, message: string, fields: string[] = []) => refusal(c, { code, message, fields });
  const store = host.run.store;
  const lead = c.leadId ? store.records.get(c.leadId) : undefined;
  if (!c.leadId || !lead) return refused('INVALID_CROSS_REFERENCE_KEY', 'valid leadId is required');
  if (!c.convertedStatus) return refused('REQUIRED_FIELD_MISSING', 'convertedStatus is required.', ['Status']);
  const status = rowsNamed(host.run, 'LeadStatus').find((s) => stringIn(s.fields.get('masterlabel')?.value)?.toLowerCase() === c.convertedStatus!.toLowerCase());
  const isConverted = (slots: Slots) => slots.get('isconverted')?.value?.t === 'Boolean' && slots.get('isconverted')!.value!.v === true;
  if (!status || !isConverted(status.fields)) return refused('INVALID_STATUS', `invalid convertedStatus: ${c.convertedStatus}`, ['Status']);
  if (isConverted(lead.fields)) {
    const contact = store.records.get(stringIn(lead.fields.get('convertedcontactid')?.value) ?? '');
    const named = [stringIn(contact?.fields.get('firstname')?.value), stringIn(contact?.fields.get('lastname')?.value)].filter(Boolean).join(' ');
    return refused('CANNOT_UPDATE_CONVERTED_LEAD', `This lead was already converted to the contact ${named} on ${messageDate(lead.fields.get('converteddate')?.value)}.`);
  }
  if (ownerIsInactive(host, c, lead)) {
    if (makesRecords(c)) return refused('INACTIVE_OWNER_OR_USER', 'Record owner cannot be an inactive user.');
    if (c.ownerId) throw new NotImplementedError('a lead conversion that creates no record and names an inactive owner', host.loc);
  }
  return { c, lead, status: stringIn(status.fields.get('masterlabel')?.value) ?? c.convertedStatus };
}

const makesRecords = (c: LeadRequest): boolean => !c.accountId || !c.contactId || !(c.opportunityId || c.doNotCreateOpportunity);

function ownerIsInactive(host: SaveHost, c: LeadRequest, lead: StoredRecord): boolean {
  const owner = c.ownerId ?? stringIn(lead.fields.get('ownerid')?.value);
  return host.run.store.records.get(owner ?? '')?.fields.get('isactive')?.value?.v === false;
}

const isReady = (r: Ready | Converted): r is Ready => 'lead' in r;

interface Refused {
  object: string;
  error: RowError;
}

const isRefused = (v: unknown): v is Refused => typeof v === 'object' && v !== null && 'error' in v;

function saved(host: SaveHost, verb: 'insert' | 'update', object: string, rows: ApexObject[]): RowResult[] | Refused {
  const results = rows.length ? save(host, { verb, rows, allOrNone: false, uncounted: true, once: true, plan: verb === 'update' ? withoutDuplicateRules : undefined }) : [];
  const error = results.flatMap((r) => r.errors)[0];
  return error ? { object, error } : results;
}

function insertedIds(host: SaveHost, object: string, records: readonly (ApexObject | null)[]): (string | null)[] | Refused {
  const results = saved(host, 'insert', object, records.flatMap((r) => r ?? []));
  if (isRefused(results)) return results;
  let next = 0;
  return records.map((r) => (r ? results[next++]!.id! : null));
}

const hasUpdateTriggers = ({ triggers }: SaveHost, object: string): boolean => triggers.on(object, 'before update').length + triggers.on(object, 'after update').length > 0;

function refuseUnrequired(host: SaveHost, d: SObjectDescribe): void {
  const automated = d.validationRules?.length || d.recordFlows?.length || d.workflowRules?.length || hasUpdateTriggers(host, d.name);
  if (automated && host.orgSettings().leadConvertRequiresValidation === false) throw new NotImplementedError('a lead conversion without "Require Validation for Converted Leads", on a Lead with triggers, validation rules, flows or workflow rules', host.loc);
}

function converted(host: SaveHost, ready: readonly Ready[]): Converted[] | Refused {
  const d = ready[0]!.lead.describe;
  refuseUnrequired(host, d);
  const owners = ready.map(({ c }) => string(c.ownerId ?? runningUserId(host.run)));
  const newAccounts = insertedIds(host, 'Account', ready.map(({ c, lead }, i) => (c.accountId ? null : made(host, 'Account', lead.fields, ACCOUNT_FROM_LEAD, { OwnerId: owners[i]! }))));
  if (isRefused(newAccounts)) return newAccounts;
  const accounts = ready.map(({ c }, i) => c.accountId ?? newAccounts[i]!);
  for (const { c, lead } of ready) if (c.accountId) fillEmpty(host, 'Account', c.accountId, lead.fields, ACCOUNT_FROM_LEAD);
  for (const { c, lead } of ready) if (c.contactId) fillEmpty(host, 'Contact', c.contactId, lead.fields, CONTACT_FROM_LEAD);
  const newContacts = insertedIds(host, 'Contact', ready.map(({ c, lead }, i) => (c.contactId ? null : made(host, 'Contact', lead.fields, CONTACT_FROM_LEAD, { AccountId: string(accounts[i]!), OwnerId: owners[i]! }))));
  if (isRefused(newContacts)) return newContacts;
  const contacts = ready.map(({ c }, i) => c.contactId ?? newContacts[i]!);
  const newOpportunities = insertedIds(host, 'Opportunity', ready.map(({ c, lead }, i) => (c.opportunityId || c.doNotCreateOpportunity ? null : opportunityFor(host, c, lead.fields, { AccountId: string(accounts[i]!), ContactId: string(contacts[i]!), OwnerId: owners[i]! }))));
  if (isRefused(newOpportunities)) return newOpportunities;
  for (const id of newOpportunities) if (id) keepCloseDateGap(host, id);
  const opportunities = ready.map(({ c }, i) => c.opportunityId ?? newOpportunities[i]!);

  const leads = ready.map(({ c, status }, i) => {
    const set: Record<string, Value> = { Id: string(c.leadId!), IsConverted: boolean(true), Status: string(status), ConvertedAccountId: string(accounts[i]!), ConvertedContactId: string(contacts[i]!), ConvertedDate: dateValue(Math.floor(nowMs() / 86_400_000)) };
    if (opportunities[i]) set.ConvertedOpportunityId = string(opportunities[i]!);
    return record(d, new Map(Object.entries(set).map(([name, value]) => [name.toLowerCase(), { name, value }])));
  });
  const kept = saved(host, 'update', 'Lead', leads);
  if (isRefused(kept)) return kept;
  ready.forEach(({ c }, i) => {
    const note = (object: string, id: string, existing: string | null) => historyEvent(host, host.sobject(object)!, id, `${object.toLowerCase()}${existing ? 'UpdatedByLead' : 'CreatedFromLead'}`);
    note('Account', accounts[i]!, c.accountId);
    note('Contact', contacts[i]!, c.contactId);
    if (opportunities[i]) note('Opportunity', opportunities[i]!, c.opportunityId);
    historyEvent(host, d, c.leadId!, 'leadConverted');
  });
  return ready.map(({ c }, i) => ({ leadId: c.leadId, accountId: accounts[i]!, contactId: contacts[i]!, opportunityId: opportunities[i]!, errors: [] }));
}

const blocked = (c: LeadRequest, e: RowError): Converted => refusal(c, { code: e.code, message: `There was an error converting the lead. Please resolve the following error and try again: \n${e.message}`, fields: e.fields });

function refusedSave(host: SaveHost, c: LeadRequest, { object, error }: Refused): Converted {
  if (error.code === 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY') return blocked(c, error);
  if (error.code !== 'FIELD_CUSTOM_VALIDATION_EXCEPTION') throw new NotImplementedError(`a conversion whose save of the ${object} is refused: ${error.code}`, host.loc);
  return refusal(c, { code: error.code, message: `Validation error on ${object}: ${error.message}`, fields: [] });
}

function convertException(rows: DmlRow[]): ApexException {
  const failed = rows[0]!;
  const err = new ApexException('System.DmlException', `ConvertLead failed. First exception on row ${failed.index}; first error: ${failed.code}, ${failed.message}: [${failed.fields.join(', ')}]`);
  err.data = rows;
  return err;
}

function convertAlone(host: SaveHost, c: LeadRequest): Converted {
  const ready = readied(host, c);
  if (!isReady(ready)) return ready;
  const point = undoPoint(host.run);
  const done = converted(host, [ready]);
  if (Array.isArray(done)) return done[0]!;
  point.refuse();
  return refusedSave(host, c, done);
}

function refuseUnrecorded(host: SaveHost, ready: readonly Ready[]): void {
  const gap = (what: string) => new NotImplementedError(`a conversion of several leads ${what}`, host.loc);
  if (new Set(ready.map((r) => r.c.leadId)).size < ready.length) throw gap('that names a lead twice');
  for (const [object, key] of [['Account', 'accountId'], ['Contact', 'contactId']] as const) {
    if (ready.some((r) => r.c[key]) && hasUpdateTriggers(host, object)) throw gap(`into an existing ${object} that has update triggers`);
  }
}

function convertList(host: SaveHost, converts: readonly LeadRequest[]): Converted[] {
  const checked = converts.map((c) => readied(host, c));
  const ready = checked.filter(isReady);
  if (ready.length < 2) return converts.map((c) => convertAlone(host, c));
  refuseUnrecorded(host, ready);
  const bulk = undoPoint(host.run);
  const done = converted(host, ready);
  if (Array.isArray(done)) {
    let next = 0;
    return checked.map((r) => (isReady(r) ? done[next++]! : r));
  }
  const { object, error } = done;
  const settled = error.code === 'FIELD_CUSTOM_VALIDATION_EXCEPTION' || (object === 'Lead' && error.code === 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY' && !error.chain);
  if (!settled) throw new NotImplementedError(`a conversion of several leads that ${error.code} refuses`, host.loc);
  bulk.refuse();
  return converts.map((c) => convertAlone(host, c));
}

export function convertLeads(host: SaveHost, converts: readonly LeadRequest[], allOrNone: boolean): Converted[] {
  countDml(host.run, converts.length, host.loc);
  const call = undoPoint(host.run);
  try {
    const out = convertList(host, converts);
    const failed = out.flatMap((done, index) => done.errors.slice(0, 1).map((e) => ({ ...e, index, id: done.leadId })));
    if (allOrNone && failed.length) throw convertException(failed);
    return out;
  } catch (err) {
    if (err instanceof ApexException) call.refuse();
    throw err;
  }
}
