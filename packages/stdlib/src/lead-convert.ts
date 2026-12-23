// Lead conversion (cases dml/354, dml/355): Database.LeadConvert, Database.convertLead and Database.LeadConvertResult. A converted lead makes an account, a contact and an opportunity (or uses the ones named),
// takes the values of the standard lead field mapping, and is itself updated as converted. The mapping of custom fields comes from the project's LeadConvertSettings source (case dml/342): a record the conversion makes takes them, an account it uses as it is does not.

import { ApexException, MS_PER_DAY, boolean, dateValue, definePlugin, findField, nowMs, nullPointer, string, temporalOf, type ApexObject, type NativeContext, type NativeInstanceMethod, type Value } from '@napex/plugin-api';
import { listOf, resultValue as dbResult } from './database-results.ts';
import { offsetAt } from './date-zones.ts';
import { fire } from './order-of-execution/fire.ts';
import { record, save, sobject } from './order-of-execution/index.ts';
import type { DmlRow, RowError } from './order-of-execution/index.ts';
import { orgStore, rowsNamed } from './org-store.ts';
import { runningTimeZone, runningUserId } from './userinfo.ts';

/** The settings of one conversion, as the setters of Database.LeadConvert leave them. */
interface Convert {
  leadId: string | null;
  convertedStatus: string | null;
  accountId: string | null;
  contactId: string | null;
  opportunityId: string | null;
  opportunityName: string | null;
  doNotCreateOpportunity: boolean;
  ownerId: string | null;
}

interface Converted {
  leadId: string | null;
  accountId: string | null;
  contactId: string | null;
  opportunityId: string | null;
  errors: RowError[];
}

type Slots = ReadonlyMap<string, { name: string; value: Value }>;

/** The lead field and the field it fills, by the standard mapping (case dml/354: the lead's Description goes to the contact only, its Company to the account's Name and the opportunity's). */
const ACCOUNT_FROM_LEAD: [string, string][] = [['Company', 'Name'], ['Phone', 'Phone'], ['Fax', 'Fax'], ['Website', 'Website'], ['Industry', 'Industry'], ['AnnualRevenue', 'AnnualRevenue'], ['NumberOfEmployees', 'NumberOfEmployees'], ['Rating', 'Rating'], ['Street', 'BillingStreet'], ['City', 'BillingCity'], ['State', 'BillingState'], ['PostalCode', 'BillingPostalCode'], ['Country', 'BillingCountry']];
const CONTACT_FROM_LEAD: [string, string][] = [['FirstName', 'FirstName'], ['LastName', 'LastName'], ['Salutation', 'Salutation'], ['Title', 'Title'], ['Email', 'Email'], ['Phone', 'Phone'], ['MobilePhone', 'MobilePhone'], ['Fax', 'Fax'], ['Description', 'Description'], ['LeadSource', 'LeadSource'], ['Street', 'MailingStreet'], ['City', 'MailingCity'], ['State', 'MailingState'], ['PostalCode', 'MailingPostalCode'], ['Country', 'MailingCountry']];

/** The days from the epoch to today, in the running user's time zone. */
function today(ctx: NativeContext): number {
  const now = nowMs();
  return Math.floor((now + offsetAt(runningTimeZone(ctx), now)) / MS_PER_DAY);
}

/**
 * The last day of the calendar quarter `day` is in: the CloseDate of an opportunity a conversion makes (case dml/354).
 * The org gave 31 December on 21 and on 22 December 2026, so it is no fixed number of days. The end of the month or the
 * year fits those two days as well: the quarter is a judgment (docs/explanation/design/principles.md) until the case is recorded in another month.
 */
function quarterEnd(day: number): number {
  const d = new Date(day * MS_PER_DAY);
  return Date.UTC(d.getUTCFullYear(), Math.floor(d.getUTCMonth() / 3) * 3 + 3, 0) / MS_PER_DAY;
}

/** The settings a LeadConvert holds in its fields (`lc.convertedStatus = ...` and `lc.setConvertedStatus(...)` are the same). */
const stateOf = (self: Value): Convert => {
  const f = (self as { v: ApexObject }).v.fields;
  const flag = f.get('doNotCreateOpportunity');
  return {
    leadId: text(f.get('leadId')),
    convertedStatus: text(f.get('convertedStatus')),
    accountId: text(f.get('accountId')),
    contactId: text(f.get('contactId')),
    opportunityId: text(f.get('opportunityId')),
    opportunityName: text(f.get('opportunityName')),
    doNotCreateOpportunity: flag?.t === 'Boolean' && flag.v,
    ownerId: text(f.get('ownerId')),
  };
};
const text = (v: Value | undefined | null): string | null => (v?.t === 'String' ? v.v : null);

/** The values the mapping takes from the lead for the object, by target field. */
function mapped(ctx: NativeContext, object: string, lead: Slots, standard: [string, string][]): [string, Value][] {
  const d = ctx.sobject(object)!;
  // The custom lead fields of the project's mapping follow the standard ones (case dml/342).
  const mapping = [...standard, ...(ctx.sobject('Lead')?.leadConvertMappings ?? []).filter((m) => m.output.toLowerCase() === object.toLowerCase()).map((m): [string, string] => [m.from, m.to])];
  return mapping.flatMap(([from, to]): [string, Value][] => {
    const held = lead.get(from.toLowerCase())?.value;
    const target = findField(d, to);
    return held !== null && held !== undefined && target ? [[target.name, held]] : [];
  });
}

/** A new record of the object with the fields the mapping takes from the lead, and what the conversion adds. */
function made(ctx: NativeContext, object: string, lead: Slots, standard: [string, string][], extra: Record<string, Value>): ApexObject {
  const rec = record(ctx.sobject(object)!, new Map());
  const fields = sobject(rec).fields;
  for (const [name, value] of [...mapped(ctx, object, lead, standard), ...Object.entries(extra)]) fields.set(name.toLowerCase(), { name, value });
  return rec;
}

/** An account or contact the conversion uses as it is takes the mapped values only where it has none (case dml/476). */
function fillEmpty(ctx: NativeContext, object: string, id: string, lead: Slots, standard: [string, string][]): void {
  const held = orgStore(ctx).records.get(id);
  if (!held) return;
  const missing = mapped(ctx, object, lead, standard).filter(([name]) => (held.fields.get(name.toLowerCase())?.value ?? null) === null);
  if (!missing.length) return;
  const rec = record(ctx.sobject(object)!, new Map());
  const fields = sobject(rec).fields;
  for (const [name, value] of [['Id', string(id)] as [string, Value], ...missing]) fields.set(name.toLowerCase(), { name, value });
  save(ctx, { verb: 'update', rows: [rec], allOrNone: true });
}

/** The Id of a record the conversion saves: it goes through the save plan, so the triggers of the object run. */
const insertedId = (ctx: NativeContext, rec: ApexObject): string => save(ctx, { verb: 'insert', rows: [rec], allOrNone: true })[0]!.id!;

/** The date as the org words it in a message: `M/d/yyyy`, as the running user's locale. */
const messageDate = (v: Value | undefined): string => {
  const t = v ? temporalOf(v) : undefined;
  const d = t ? new Date(t.key * 86_400_000) : undefined;
  return d ? `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${d.getUTCFullYear()}` : '';
};

function convertOne(ctx: NativeContext, c: Convert): Converted {
  const refused = (code: string, message: string, fields: string[] = []): Converted => ({ leadId: c.leadId, accountId: null, contactId: null, opportunityId: null, errors: [{ code, message, fields }] });
  const store = orgStore(ctx);
  const lead = c.leadId ? store.records.get(c.leadId) : undefined;
  if (!c.leadId || !lead) return refused('INVALID_CROSS_REFERENCE_KEY', 'valid leadId is required');
  if (!c.convertedStatus) return refused('REQUIRED_FIELD_MISSING', 'convertedStatus is required.', ['Status']);
  const status = rowsNamed(ctx, 'LeadStatus').find((s) => text(s.fields.get('masterlabel')?.value)?.toLowerCase() === c.convertedStatus!.toLowerCase());
  const isConverted = (slots: Slots) => slots.get('isconverted')?.value?.t === 'Boolean' && slots.get('isconverted')!.value!.v === true;
  if (!status || !isConverted(status.fields)) return refused('INVALID_STATUS', `invalid convertedStatus: ${c.convertedStatus}`);
  if (isConverted(lead.fields)) {
    const contact = store.records.get(text(lead.fields.get('convertedcontactid')?.value) ?? '');
    const named = [text(contact?.fields.get('firstname')?.value), text(contact?.fields.get('lastname')?.value)].filter(Boolean).join(' ');
    return refused('CANNOT_UPDATE_CONVERTED_LEAD', `This lead was already converted to the contact ${named} on ${messageDate(lead.fields.get('converteddate')?.value)}.`);
  }
  const d = lead.describe;
  const owner = string(c.ownerId ?? runningUserId(ctx));
  const company = lead.fields.get('company')?.value ?? null;
  const accountId = c.accountId ?? insertedId(ctx, made(ctx, 'Account', lead.fields, ACCOUNT_FROM_LEAD, { OwnerId: owner }));
  if (c.accountId) fillEmpty(ctx, 'Account', c.accountId, lead.fields, ACCOUNT_FROM_LEAD);
  if (c.contactId) fillEmpty(ctx, 'Contact', c.contactId, lead.fields, CONTACT_FROM_LEAD);
  const contactId = c.contactId ?? insertedId(ctx, made(ctx, 'Contact', lead.fields, CONTACT_FROM_LEAD, { AccountId: string(accountId), OwnerId: owner }));
  let opportunityId: string | null = c.opportunityId;
  if (!opportunityId && !c.doNotCreateOpportunity) {
    const stage = findField(ctx.sobject('Opportunity')!, 'StageName')?.picklist?.[0]?.value;
    const extra: Record<string, Value> = { AccountId: string(accountId), CloseDate: dateValue(quarterEnd(today(ctx))), OwnerId: owner };
    const name = c.opportunityName ?? text(company);
    if (name) extra.Name = string(name);
    if (stage) extra.StageName = string(stage);
    // The insert makes the contact the opportunity's primary contact role (platform/opportunity-contact.ts, case dml/476).
    extra.ContactId = string(contactId);
    opportunityId = insertedId(ctx, made(ctx, 'Opportunity', lead.fields, [['LeadSource', 'LeadSource']], extra));
  }
  // The lead is updated as converted: before and after update triggers run on it, as on any update.
  const prior = lead.fields;
  const converted: Record<string, Value> = { IsConverted: boolean(true), Status: string(status.fields.get('masterlabel')!.value!.t === 'String' ? (status.fields.get('masterlabel')!.value as { v: string }).v : c.convertedStatus), ConvertedAccountId: string(accountId), ConvertedContactId: string(contactId), ConvertedDate: dateValue(today(ctx)) };
  if (opportunityId) converted.ConvertedOpportunityId = string(opportunityId);
  const incoming = record(d, new Map(prior));
  for (const [name, value] of Object.entries(converted)) sobject(incoming).fields.set(name.toLowerCase(), { name, value });
  const before = fire(ctx, d, 'update', true, [incoming], [record(d, prior, true)]);
  if (before) return { ...refused(before.code, before.message, before.fields), leadId: c.leadId };
  store.records.update(c.leadId, (fields) => sobject(incoming).fields.forEach((slot, key) => key !== 'id' && fields.set(key, { ...slot })), { asIs: true });
  const after = fire(ctx, d, 'update', false, [record(d, store.records.get(c.leadId)!.fields, true)], [record(d, prior, true)]);
  if (after) return { ...refused(after.code, after.message, after.fields), leadId: c.leadId };
  return { leadId: c.leadId, accountId, contactId, opportunityId, errors: [] };
}

/** `ConvertLead failed. First exception on row 0; first error: CODE, message: [fields]` (case dml/355). */
function convertException(failed: DmlRow): ApexException {
  const err = new ApexException('System.DmlException', `ConvertLead failed. First exception on row ${failed.index}; first error: ${failed.code}, ${failed.message}: [${failed.fields.join(', ')}]`);
  err.data = [failed];
  return err;
}

/** Converts each; under all or none the first refusal throws and what the earlier conversions saved is undone. */
function convertAll(ctx: NativeContext, converts: Convert[], allOrNone: boolean): Converted[] {
  const store = orgStore(ctx);
  const mark = store.records.mark();
  const out: Converted[] = [];
  for (const [index, c] of converts.entries()) {
    const done = convertOne(ctx, c);
    if (done.errors.length && allOrNone) {
      store.records.rollback(mark);
      throw convertException({ ...done.errors[0]!, index, id: c.leadId });
    }
    out.push(done);
  }
  return out;
}

export const leadConvertPlugin = definePlugin({
  name: 'stdlib/lead-convert',
  register(r) {
    const setter = (key: keyof Convert, param: string): NativeInstanceMethod => ({
      params: [param],
      returns: 'void',
      impl: (_ctx: NativeContext, self: Value, [v]: Value[]) => {
        (self as { v: ApexObject }).v.fields.set(key, v ?? null);
        return null;
      },
    });
    const getter = (key: keyof Convert, returns: string): NativeInstanceMethod => ({
      params: [],
      returns,
      impl: (_ctx: NativeContext, self: Value) => {
        const v = (self as { v: ApexObject }).v.fields.get(key) ?? null;
        return key === 'doNotCreateOpportunity' ? boolean(v?.t === 'Boolean' && v.v) : v;
      },
    });
    r.defineClass('LeadConvert', {
      namespace: 'Database',
      fields: { leadId: 'Id', convertedStatus: 'String', accountId: 'Id', contactId: 'Id', opportunityId: 'Id', opportunityName: 'String', ownerId: 'Id', doNotCreateOpportunity: 'Boolean' },
      constructors: [{ params: [], impl: () => {} }],
      instance: {
        setLeadId: setter('leadId', 'Id'),
        setConvertedStatus: setter('convertedStatus', 'String'),
        setAccountId: setter('accountId', 'Id'),
        setContactId: setter('contactId', 'Id'),
        setOpportunityId: setter('opportunityId', 'Id'),
        setOpportunityName: setter('opportunityName', 'String'),
        setOwnerId: setter('ownerId', 'Id'),
        setDoNotCreateOpportunity: setter('doNotCreateOpportunity', 'Boolean'),
        // Whether the new owner is mailed about the records (case dml/464). The mail itself is nothing Apex reads, so none is sent.
        setSendNotificationEmail: {
          params: ['Boolean'],
          returns: 'void',
          impl: (_ctx: NativeContext, self: Value, [v]: Value[]) => {
            if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Cannot set property sendNotificationEmail to NULL');
            (self as { v: ApexObject }).v.fields.set('sendNotificationEmail', v);
            return null;
          },
        },
        isSendNotificationEmail: {
          params: [],
          returns: 'Boolean',
          impl: (_ctx: NativeContext, self: Value) => {
            const v = (self as { v: ApexObject }).v.fields.get('sendNotificationEmail');
            return boolean(v?.t === 'Boolean' && v.v);
          },
        },
        getLeadId: getter('leadId', 'Id'),
        getConvertedStatus: getter('convertedStatus', 'String'),
        getAccountId: getter('accountId', 'Id'),
        getContactId: getter('contactId', 'Id'),
        getOpportunityId: getter('opportunityId', 'Id'),
        getOpportunityName: getter('opportunityName', 'String'),
        getOwnerId: getter('ownerId', 'Id'),
        isDoNotCreateOpportunity: getter('doNotCreateOpportunity', 'Boolean'),
      },
    });
    // The class Database.LeadConvertResult and its getters are database-result-types.ts's (case dml/243): a conversion fills the same state a JSON result has.
    const resultValue = (ctx: NativeContext, c: Converted): Value =>
      dbResult(ctx, 'LeadConvertResult', { id: c.leadId, errors: c.errors }, { ids: { leadid: c.leadId, accountid: c.accountId, contactid: c.contactId, opportunityid: c.opportunityId } });
    const flag = (v: Value | undefined): boolean => {
      if (v === null || v === undefined) throw nullPointer();
      return v.t === 'Boolean' && v.v;
    };
    const one = (ctx: NativeContext, lc: Value | undefined, all: boolean): Value => {
      if (lc === null || lc === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
      return resultValue(ctx, convertAll(ctx, [stateOf(lc)], all)[0]!);
    };
    const many = (ctx: NativeContext, list: Value | undefined, all: boolean): Value => {
      if (list === null || list === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
      const items = ((list as { v: ApexObject }).v.native as { items: Value[] }).items;
      return listOf(ctx, 'Database.LeadConvertResult', convertAll(ctx, items.map(stateOf), all).map((c) => resultValue(ctx, c)));
    };
    r.defineClass('Database', {
      statics: {
        convertLead: [
          { params: ['Database.LeadConvert'], returns: 'Database.LeadConvertResult', impl: (ctx: NativeContext, [lc]: Value[]) => one(ctx, lc, true) },
          { params: ['Database.LeadConvert', 'Boolean'], returns: 'Database.LeadConvertResult', impl: (ctx: NativeContext, [lc, all]: Value[]) => one(ctx, lc, flag(all)) },
          { params: ['List<Database.LeadConvert>'], returns: 'List<Database.LeadConvertResult>', impl: (ctx: NativeContext, [lcs]: Value[]) => many(ctx, lcs, true) },
          { params: ['List<Database.LeadConvert>', 'Boolean'], returns: 'List<Database.LeadConvertResult>', impl: (ctx: NativeContext, [lcs, all]: Value[]) => many(ctx, lcs, flag(all)) },
        ],
      },
    });
  },
});
