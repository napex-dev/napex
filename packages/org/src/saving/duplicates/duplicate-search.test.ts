import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { fakeHost } from '../../../test/fake-host.ts';
import { givenToCheck, storedToCheck } from './duplicate-search.ts';

const widget = { name: 'Widget__c', keyPrefix: 'a01', fields: [] } as unknown as SObjectDescribe;
const id = (n: number) => ({ t: 'String' as const, v: `a01${String(n).padStart(12, '0')}AAA` });

describe('what FindDuplicates may check', () => {
  it('refuses an empty list', () => {
    expect(() => givenToCheck(fakeHost([widget]).host, [])).toThrow('The list of records to check is null or empty.');
  });

  it('counts an Id named twice once against the batch of 50', () => {
    const fifty = Array.from({ length: 50 }, (_, i) => id(i));
    expect(storedToCheck(fakeHost([widget]).host, [...fifty, id(0)], () => widget)).toHaveLength(50);
    expect(() => storedToCheck(fakeHost([widget]).host, [...fifty, id(50)], () => widget)).toThrow('greater than the permitted batch size');
  });
});
