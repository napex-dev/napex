import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const shirt: SObjectDescribe = {
  name: 'Shirt__c',
  keyPrefix: 'a03',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', length: 80, createable: true, updateable: true, nillable: true },
    {
      name: 'Colours__c', type: 'multipicklist', custom: true, createable: true, updateable: true, nillable: true,
      picklist: [{ value: 'Red', label: 'Rouge', active: true }, { value: 'Grey', label: 'Gris' }],
    },
  ],
};
const run = (script: string) => orgRuntime({ objects: [shirt] }).runAnonymous(script);
const count = (condition: string) => `System.debug([SELECT COUNT() FROM Shirt__c WHERE ${condition}]);`;

describe('INCLUDES and EXCLUDES where no recording answers', () => {
  it('stops at a value the picklist lacks that only a refused row held', () => {
    const r = run(`
      insert new Shirt__c(Colours__c = 'Red');
      Database.insert(new Shirt__c(Name = 'x'.repeat(81), Colours__c = 'Plum'), false);
      ${count("Colours__c INCLUDES ('Plum')")}
    `);
    expect(r.notImplemented).toContain('a value the picklist does not define');
  });

  it('stops at an inactive value no record holds', () => {
    const r = run(`insert new Shirt__c(Colours__c = 'Red'); ${count("Colours__c EXCLUDES ('Grey')")}`);
    expect(r.notImplemented).toContain('a value the picklist does not define');
  });

  it('stops at the label of a value', () => {
    const r = run(`insert new Shirt__c(Colours__c = 'Red'); ${count("toLabel(Colours__c) INCLUDES ('Rouge')")}`);
    expect(r.notImplemented).toContain('toLabel with INCLUDES');
  });
});
