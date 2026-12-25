// What a conversion writes: the Lead's values mapped onto an Account, a Contact and an Opportunity, those records inserted, and the empty fields of existing ones filled.

import { MS_PER_DAY, NotImplementedError, dateValue, findField, string, type ApexObject, type Value, stringIn } from '@napex/apex-model';
import { fiscalYearStartsInJanuary, todayOf, unrecorded } from '../../records/index.ts';
import { record, sobject } from '../order-of-execution/rows.ts';
import { save } from '../order-of-execution/save.ts';
import type { SaveHost } from '../save-host.ts';

export interface LeadRequest {
  leadId: string | null;
  convertedStatus: string | null;
  accountId: string | null;
  contactId: string | null;
  opportunityId: string | null;
  opportunityName: string | null;
  doNotCreateOpportunity: boolean;
  ownerId: string | null;
}

export type Slots = ReadonlyMap<string, { name: string; value: Value }>;


export const ACCOUNT_FROM_LEAD: [string, string][] = [['Company', 'Name'], ['Phone', 'Phone'], ['Fax', 'Fax'], ['Website', 'Website'], ['Industry', 'Industry'], ['AnnualRevenue', 'AnnualRevenue'], ['NumberOfEmployees', 'NumberOfEmployees'], ['Rating', 'Rating'], ['Street', 'BillingStreet'], ['City', 'BillingCity'], ['State', 'BillingState'], ['PostalCode', 'BillingPostalCode'], ['Country', 'BillingCountry']];
export const CONTACT_FROM_LEAD: [string, string][] = [['FirstName', 'FirstName'], ['LastName', 'LastName'], ['Salutation', 'Salutation'], ['Title', 'Title'], ['Email', 'Email'], ['Phone', 'Phone'], ['MobilePhone', 'MobilePhone'], ['Fax', 'Fax'], ['Description', 'Description'], ['LeadSource', 'LeadSource'], ['Street', 'MailingStreet'], ['City', 'MailingCity'], ['State', 'MailingState'], ['PostalCode', 'MailingPostalCode'], ['Country', 'MailingCountry']];

const CLOSE_DATE_GAP = 'the CloseDate of a converted opportunity, where the ends of the month, the quarter and the fiscal year differ';

function closeDateOf(host: SaveHost): Value {
  const day = todayOf(host.run, host.loc);
  const now = new Date(day * MS_PER_DAY);
  return now.getUTCMonth() === 11 && fiscalYearStartsInJanuary(host.run) ? dateValue(Date.UTC(now.getUTCFullYear(), 11, 31) / MS_PER_DAY) : unrecorded(CLOSE_DATE_GAP);
}

export function keepCloseDateGap(host: SaveHost, id: string): void {
  const value = closeDateOf(host);
  if (value?.t === 'Ref') host.run.store.records.update(id, (fields) => fields.set('closedate', { name: 'CloseDate', value }), { asIs: true });
}

function mapped(host: SaveHost, object: string, lead: Slots, standard: [string, string][]): [string, Value][] {
  const d = host.sobject(object)!;
  const mapping = [...standard, ...(host.sobject('Lead')?.leadConvertMappings ?? []).filter((m) => m.output.toLowerCase() === object.toLowerCase()).map((m): [string, string] => [m.from, m.to])];
  return mapping.flatMap(([from, to]): [string, Value][] => {
    const held = lead.get(from.toLowerCase())?.value;
    const target = findField(d, to);
    return held !== null && held !== undefined && target ? [[target.name, held]] : [];
  });
}

export function made(host: SaveHost, object: string, lead: Slots, standard: [string, string][], extra: Record<string, Value>): ApexObject {
  const rec = record(host.sobject(object)!, new Map());
  const fields = sobject(rec).fields;
  for (const [name, value] of [...mapped(host, object, lead, standard), ...Object.entries(extra)]) fields.set(name.toLowerCase(), { name, value });
  return rec;
}

export function fillEmpty(host: SaveHost, object: string, id: string, lead: Slots, standard: [string, string][]): void {
  const held = host.run.store.records.get(id);
  if (!held) return;
  const missing = mapped(host, object, lead, standard).filter(([name]) => (held.fields.get(name.toLowerCase())?.value ?? null) === null);
  if (!missing.length) return;
  const rec = record(host.sobject(object)!, new Map());
  const fields = sobject(rec).fields;
  for (const [name, value] of [['Id', string(id)] as [string, Value], ...missing]) fields.set(name.toLowerCase(), { name, value });
  const [saved] = save(host, { verb: 'update', rows: [rec], allOrNone: false, uncounted: true });
  const [refused] = saved!.errors;
  if (refused) throw new NotImplementedError(`a conversion whose update of the existing ${object} is refused: ${refused.code}`, host.loc);
}

export function opportunityFor(host: SaveHost, c: LeadRequest, lead: Slots, ids: Record<string, Value>): ApexObject {
  const stage = findField(host.sobject('Opportunity')!, 'StageName')?.picklist?.[0]?.value;
  const extra: Record<string, Value> = { ...ids, CloseDate: closeDateOf(host) };
  const name = c.opportunityName ?? stringIn(lead.get('company')?.value);
  if (name) extra.Name = string(name);
  if (stage) extra.StageName = string(stage);
  return made(host, 'Opportunity', lead, [['LeadSource', 'LeadSource']], extra);
}
