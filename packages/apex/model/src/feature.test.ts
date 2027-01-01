import { describe, expect, it } from 'vitest';
import { feature, platformName, referenceName } from './feature.ts';

describe('feature', () => {
  it('hides a part in the general form unless it is marked as the platform\'s own', () => {
    expect(feature`operator ${platformName('Add')} on ${'Invoice'}`).toEqual({ text: 'operator Add on Invoice', general: 'operator Add on …' });
  });

  it('keeps what a feature put into another one hides', () => {
    expect(feature`Get Records with ${feature`filter logic ${'1 AND 2'}`}`).toEqual({ text: 'Get Records with filter logic 1 AND 2', general: 'Get Records with filter logic …' });
  });

  it('shows of a reference only the global it reads', () => {
    expect(['$Setup.Mine__c.Rate__c', '$Record', 'Invoice.Total__c'].map((name) => referenceName(name).general)).toEqual(['$Setup.…', '$Record', '…']);
  });
});
