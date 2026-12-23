import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// Synthetic describes; the conformance case describe/014 checks against the org.
const account: SObjectDescribe = {
  name: 'Account',
  queryable: true,
  createable: true,
  updateable: true,
  deletable: true,
  searchable: true,
  fields: [
    { name: 'Name', type: 'string' },
    { name: 'Description', type: 'textarea', length: 32000 },
    { name: 'BillingAddress', type: 'address' },
    { name: 'AnnualRevenue', type: 'currency' },
    { name: 'Secret__c', type: 'string', hidden: true },
  ],
};
const event: SObjectDescribe = { name: 'Sb_Event__e', createable: true, fields: [{ name: 'Id', type: 'id' }] };
const fromSource: SObjectDescribe = { name: 'Gadget__c', partial: true, fields: [{ name: 'Id', type: 'id' }] };
const objects = [account, event, fromSource];

const runtime = () => orgRuntime({ objects });
const run = (script: string) => runtime().runAnonymous(script);
const debug = (script: string) => {
  const r = run(script);
  expect(r.notImplemented).toBeNull();
  expect(r.exception).toBeNull();
  return r.debug.map((d) => d.message);
};

describe('describe access flags', () => {
  it('read the object flags from the mirror', () => {
    const flags = (t: string) => debug(`Schema.DescribeSObjectResult d = ${t}.SObjectType.getDescribe(); System.debug(d.isQueryable() + ' ' + d.isCreateable() + ' ' + d.isUpdateable() + ' ' + d.isDeletable() + ' ' + d.isSearchable() + ' ' + d.isMergeable() + ' ' + d.isAccessible());`)[0];
    const [a, e] = [flags('Account'), flags('Sb_Event__e')];
    expect(a).toBe('true true true true true true true');
    expect(e).toBe('false true false false false false true');
  });

  it('read a flag the mirror leaves out as false, except searchable on a partial object, which is a gap', () => {
    expect(debug(`System.debug(Gadget__c.SObjectType.getDescribe().isQueryable());`)).toEqual(['false']);
    expect(run(`Object o = Gadget__c.SObjectType.getDescribe().isSearchable();`).notImplemented).toMatch(/isSearchable\(\) of Gadget__c/);
  });

  it('give the field flags by type, as the org does', () => {
    const flags = (f: string) => debug(`Schema.DescribeFieldResult d = Account.SObjectType.getDescribe().fields.getMap().get('${f}').getDescribe(); System.debug(d.isAccessible() + ' ' + d.isFilterable() + ' ' + d.isSortable() + ' ' + d.isGroupable());`)[0];
    expect(flags('name')).toBe('true true true true');
    expect(flags('description')).toBe('true false false false');
    expect(flags('billingaddress')).toBe('true true false false');
    expect(flags('annualrevenue')).toBe('true true true false');
  });

  it('leave a hidden field out of the map when the schema models the building user (a recorded org), and keep it otherwise', () => {
    const script = `System.debug(Account.SObjectType.getDescribe().fields.getMap().containsKey('secret__c'));`;
    const hiding = orgRuntime({ objects, org: { hidesFields: true } }).runAnonymous(script);
    expect(hiding.debug.map((d) => d.message)).toEqual(['false']);
    expect(debug(script)).toEqual(['true']);
    expect(debug(`System.debug(Account.SObjectType.getDescribe().fields.getMap().get('secret__c').getDescribe().isAccessible());`)).toEqual(['true']);
  });
});
