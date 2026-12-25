// Database.LeadConvert, Database.convertLead and Database.LeadConvertResult: each reads its arguments, converts and shapes the result.
import { saveHost } from '../apex-host/index.ts';
import { resultValue as dbResult } from './database-results.ts';
import { ApexException, boolean, defineNativeClasses, nullPointer, type ApexObject, type NativeContext, type NativeInstanceMethod, type Value, stringIn } from '@napex/apex-model';
import { convertLeads, type Converted, type LeadRequest } from '@napex/org/saving';

const stateOf = (self: Value): LeadRequest => {
  const f = (self as { v: ApexObject }).v.fields;
  const flag = f.get('doNotCreateOpportunity');
  return {
    leadId: stringIn(f.get('leadId')),
    convertedStatus: stringIn(f.get('convertedStatus')),
    accountId: stringIn(f.get('accountId')),
    contactId: stringIn(f.get('contactId')),
    opportunityId: stringIn(f.get('opportunityId')),
    opportunityName: stringIn(f.get('opportunityName')),
    doNotCreateOpportunity: flag?.t === 'Boolean' && flag.v,
    ownerId: stringIn(f.get('ownerId')),
  };
};

export const leadConvertClasses = defineNativeClasses({
  name: 'apex-classes/lead-convert',
  register(r) {
    const setter = (key: keyof LeadRequest, param: string): NativeInstanceMethod => ({
      params: [param],
      returns: 'void',
      impl: (_ctx: NativeContext, self: Value, [v]: Value[]) => {
        (self as { v: ApexObject }).v.fields.set(key, v ?? null);
        return null;
      },
    });
    const getter = (key: keyof LeadRequest, returns: string): NativeInstanceMethod => ({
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
    const resultValue = (ctx: NativeContext, c: Converted): Value =>
      dbResult(ctx, 'LeadConvertResult', { id: c.leadId, errors: c.errors }, { ids: { leadid: c.leadId, accountid: c.accountId, contactid: c.contactId, opportunityid: c.opportunityId } });
    const flag = (v: Value | undefined): boolean => {
      if (v === null || v === undefined) throw nullPointer();
      return v.t === 'Boolean' && v.v;
    };
    const one = (ctx: NativeContext, lc: Value | undefined, all: boolean): Value => {
      if (lc === null || lc === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
      return resultValue(ctx, convertLeads(saveHost(ctx), [stateOf(lc)], all)[0]!);
    };
    const many = (ctx: NativeContext, list: Value | undefined, all: boolean): Value => {
      if (list === null || list === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
      const items = ctx.items(list)!;
      return ctx.listOf('Database.LeadConvertResult', convertLeads(saveHost(ctx), items.map(stateOf), all).map((c) => resultValue(ctx, c)));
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
