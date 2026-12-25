import { describe, expect, it } from 'vitest';
import { unreadSettings, type FieldDescribe, type OrgSettings, type SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const id: FieldDescribe = { name: 'Id', type: 'id' };
const f = (name: string, type: FieldDescribe['type'] = 'string'): FieldDescribe => ({ name, type, createable: true, updateable: true, nillable: true });
const object = (name: string, keyPrefix: string, fields: FieldDescribe[], extra: Partial<SObjectDescribe> = {}): SObjectDescribe => ({ name, keyPrefix, fields: [id, ...fields], ...extra });
const run = (objects: SObjectDescribe[], code: string, settings: Partial<OrgSettings> = {}) =>
  orgRuntime({
    objects,
    setupData: objects.some((o) => o.name === 'LeadStatus') ? [{ sobject: 'LeadStatus', id: '01Q000000000001AAA', fields: [{ name: 'MasterLabel', value: { t: 'String', v: 'Done' } }, { name: 'IsConverted', value: { t: 'Boolean', v: true } }] }] : [],
    org: { orgSettings: () => ({ ...unreadSettings(), personAccounts: false, contactsToMultipleAccounts: false, multiCurrency: false, ...settings }) },
  }).runAnonymous(code).notImplemented;

describe('the platform writes of a merge and a conversion', () => {
  it('stops a merge of an object with delete flows', () => {
    const flowed = object('Thing__c', 'a01', [f('Name')], { recordFlows: [{ name: 'Gone', phase: 'before', on: ['delete'] }] });
    expect(run([flowed], `Thing__c a = new Thing__c(); Thing__c b = new Thing__c(); insert a; insert b; Database.merge(a, b);`)).toMatch(/merge of Thing__c, which has delete flows/);
  });

  it('stops a merge of an object whose automation no org recorded in a merge', () => {
    const ruled = object('Case', '500', [f('Subject')], { validationRules: [{ name: 'Rule', formula: 'false', message: 'no' }] });
    expect(run([ruled], `Case a = new Case(); Case b = new Case(); insert a; insert b; Database.merge(a, b);`)).toMatch(/merge of Case, which has flows, workflow rules or validation rules/);
  });

  it('stops a conversion without "Require Validation for Converted Leads" on a Lead with validation rules', () => {
    const lead = object('Lead', '00Q', [f('LastName'), f('Company')], { validationRules: [{ name: 'Rule', formula: 'false', message: 'no' }] });
    const status = object('LeadStatus', '01Q', [f('MasterLabel'), f('IsConverted', 'boolean')]);
    const code = `Lead l = new Lead(LastName = 'a', Company = 'b'); Database.LeadConvert lc = new Database.LeadConvert(); lc.setConvertedStatus('Done');
Database.insert(new List<Lead>{ l }, false); lc.setLeadId(l.Id); Database.convertLead(lc);`;
    expect(run([lead, status], code, { leadConvertRequiresValidation: false })).toMatch(/Require Validation for Converted Leads/);
  });
});
