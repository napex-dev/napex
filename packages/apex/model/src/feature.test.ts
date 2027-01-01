import { describe, expect, it } from 'vitest';
import { feature, safeToShow, referenceName } from './feature.ts';

describe('feature', () => {
  it('hides a part in the general form unless it is marked as safe to show', () => {
    expect(feature`operator ${safeToShow('Add')} on ${'Invoice'}`).toEqual({ text: 'operator Add on Invoice', general: 'operator Add on …' });
  });

  it('keeps what a feature put into another one hides', () => {
    expect(feature`Get Records with ${feature`filter logic ${'1 AND 2'}`}`).toEqual({ text: 'Get Records with filter logic 1 AND 2', general: 'Get Records with filter logic …' });
  });

  it('shows of a reference only the global it reads, and a field of $Flow that Salesforce gives', () => {
    const general = { '$Setup.Mine__c.Rate__c': '$Setup.…', $Record: '$Record', 'Invoice.Total__c': '…', '$Flow.InterviewGuid': '$Flow.InterviewGuid', '$Flow.Mine': '$Flow.…', $Mine: '…', '$Mine.Rate__c': '…' };
    expect(Object.keys(general).map((name) => referenceName(name).general)).toEqual(Object.values(general));
  });
});
