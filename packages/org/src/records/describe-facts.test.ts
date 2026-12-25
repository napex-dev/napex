import { describe, expect, it } from 'vitest';
import type { FieldDescribe, SObjectDescribe } from '@napex/apex-model';
import { filterableType, groupableType, isFeedEnabled, isUndeletable } from './index.ts';

const field = (type: string, length?: number) => ({ name: 'F__c', type, length }) as unknown as FieldDescribe;
const object = (name: string) => ({ name, deletable: true, fields: [] }) as unknown as SObjectDescribe;

describe('what a describe says', () => {
  it('treats a short text area as a string, and a long one as neither filterable nor groupable', () => {
    expect([filterableType(field('textarea', 255)), filterableType(field('textarea', 32000)), groupableType(field('currency'))]).toEqual([true, false, false]);
  });

  it('finds feeds by the object Feed, and never undeletes a share', () => {
    expect(isFeedEnabled(object('Account'), (name) => name === 'AccountFeed')).toBe(true);
    expect([isUndeletable(object('Account')), isUndeletable(object('AccountShare'))]).toEqual([true, false]);
  });
});
