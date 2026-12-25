import { afterEach, describe, expect, it, vi } from 'vitest';
import { unreadSettings, type FieldDescribe, type SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const id: FieldDescribe = { name: 'Id', type: 'id' };
const f = (name: string, type: FieldDescribe['type'] = 'string'): FieldDescribe => ({ name, type, createable: true, updateable: true, nillable: true });
const object = (name: string, keyPrefix: string, fields: FieldDescribe[]): SObjectDescribe => ({ name, keyPrefix, fields: [id, { ...f('Name'), nameField: true }, ...fields] });
const objects = [
  object('Lead', '00Q', [f('LastName'), f('Company'), f('Status'), f('IsConverted', 'boolean'), f('OwnerId', 'id'), f('ConvertedAccountId', 'id'), f('ConvertedContactId', 'id'), f('ConvertedOpportunityId', 'id'), f('ConvertedDate', 'date')]),
  object('Account', '001', [f('OwnerId', 'id')]),
  object('Contact', '003', [f('LastName'), f('OwnerId', 'id'), f('AccountId', 'id')]),
  object('LeadStatus', '01Q', [f('MasterLabel'), f('IsConverted', 'boolean')]),
  object('Opportunity', '006', [f('OwnerId', 'id'), f('AccountId', 'id'), f('ContactId', 'id'), f('StageName'), f('CloseDate', 'date')]),
  object('OpportunityContactRole', '00K', [f('OpportunityId', 'id'), f('ContactId', 'id'), f('IsPrimary', 'boolean')]),
];
const status = { sobject: 'LeadStatus', id: '01Q000000000001AAA', fields: [{ name: 'MasterLabel', value: { t: 'String' as const, v: 'Done' } }, { name: 'IsConverted', value: { t: 'Boolean' as const, v: true } }] };
const convert = `Lead l = new Lead(LastName = 'a', Company = 'b'); insert l;
Database.LeadConvert lc = new Database.LeadConvert(); lc.setLeadId(l.Id); lc.setConvertedStatus('Done');
Database.convertLead(lc);
`;

const run = (day: string, query: string) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(day));
  return orgRuntime({ objects, setupData: [status], org: { orgSettings: () => ({ ...unreadSettings(), personAccounts: false, contactsToMultipleAccounts: false, multiCurrency: false }) } }).runAnonymous(convert + query);
};

afterEach(() => vi.useRealTimers());

describe('the CloseDate of a converted opportunity', () => {
  it('is the end of the year in December', () => {
    const r = run('2026-12-10T12:00:00Z', `System.debug([SELECT CloseDate FROM Opportunity].CloseDate);`);
    expect([r.notImplemented, r.debug.map((d) => d.message)]).toEqual([null, ['2026-12-31 00:00:00']]);
  });

  it('stops a read in a month where month, quarter and year end differ', () => {
    expect(run('2026-05-10T12:00:00Z', `System.debug([SELECT CloseDate FROM Opportunity].CloseDate);`).notImplemented).toMatch(/CloseDate of a converted opportunity/);
  });

  it('leaves the conversion and the other fields working', () => {
    const r = run('2026-05-10T12:00:00Z', `System.debug([SELECT Name FROM Opportunity].Name);`);
    expect([r.notImplemented, r.exception, r.debug.map((d) => d.message)]).toEqual([null, null, ['b']]);
  });
});
