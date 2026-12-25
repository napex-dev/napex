import { describe, expect, it } from 'vitest';
import { string, type SObjectDescribe, type Value } from '@napex/apex-model';
import { createOrgRun, mergedSettings, ORGANIZATION_ID } from './index.ts';
import { fakeOrgHost } from '../../test/org-host.ts';

const setting = { name: 'Setup__c', keyPrefix: 'a02', fields: ['Id', 'SetupOwnerId', 'A__c', 'B__c'].map((name) => ({ name, type: 'string' })) } as unknown as SObjectDescribe;
const fields = (values: Record<string, string>) => new Map(Object.entries(values).map(([name, v]) => [name.toLowerCase(), { name, value: string(v) as Value }]));

describe('the settings of an owner', () => {
  it('take each empty field from the next owner that has it', () => {
    const run = createOrgRun(fakeOrgHost({ objects: [setting] }));
    run.store.records.insert(setting, fields({ SetupOwnerId: '005000000000001AAA', A__c: 'mine' }));
    run.store.records.insert(setting, fields({ SetupOwnerId: ORGANIZATION_ID, A__c: 'theirs', B__c: 'theirs' }));
    const slots = mergedSettings(run, setting, ['005000000000001AAA', ORGANIZATION_ID])!;
    expect([slots.get('a__c')!.value, slots.get('b__c')!.value]).toEqual([string('mine'), string('theirs')]);
  });
});
