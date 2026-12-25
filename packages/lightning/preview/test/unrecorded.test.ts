import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error a browser module, without types
import { withGaps } from '../src/client/unrecorded.js';

vi.mock('../src/client/runtime.js', () => ({ gap: () => {} }));

describe('a property no recording gives', () => {
  const answer = () => withGaps({ fields: { Code__c: { label: 'Code', filterable: { napexUnrecorded: 'filterable of Code__c' } } } });

  it('is a Gap where a component reads it', () => {
    expect(() => answer().fields.Code__c.filterable).toThrow('Napex gap: filterable of Code__c is not recorded');
  });

  it('is left out of a copy, so that the rest of the answer works', () => {
    expect(JSON.stringify(answer())).toBe('{"fields":{"Code__c":{"label":"Code"}}}');
    expect({ ...answer().fields.Code__c }).toEqual({ label: 'Code' });
  });
});
