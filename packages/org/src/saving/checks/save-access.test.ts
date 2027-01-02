import { newSObject, sobjectOf, string, type ApexObject, type SObjectDescribe } from '@napex/apex-model';
import { expect, it } from 'vitest';
import { createOrgRun } from '../../records/index.ts';
import { fakeHost } from '../../../test/fake-host.ts';
import { fakeOrgHost } from '../../../test/org-host.ts';
import { saveChecked } from '../index.ts';

const ME = '005000000000001AAA';
const field = (name: string, type = 'string') => ({ name, type, createable: true, updateable: true, nillable: true }) as unknown as SObjectDescribe['fields'][number];
const widget = { name: 'Widget', keyPrefix: 'a01', sharingModel: 'Private', fields: [field('Id', 'id'), field('Name'), { ...field('OwnerId', 'reference'), referenceTo: ['User'] }] } as SObjectDescribe;
const other = (name: string) => ({ name, fields: [] }) as unknown as SObjectDescribe;
const idAt = (i: number) => `a01${String(i).padStart(12, '0')}AAA`;
const seed = (sobject: string, id: string, values: Record<string, string>) => ({ sobject, id, fields: Object.entries(values).map(([name, value]) => ({ name, value: string(value) })) });

function orgOfStandardUser() {
  const widgets = Array.from({ length: 201 }, (_, i) => seed('Widget', idAt(i), { Name: 'a', OwnerId: i === 0 ? '005000000000009AAA' : ME }));
  const orgData = () => [seed('Profile', '00e1', { Name: 'Standard User' }), seed('User', ME, { ProfileId: '00e1' }), ...widgets];
  const described = new Map<string, SObjectDescribe>([['Widget', widget]]);
  const sobject = (name: string) => described.get(name) ?? described.set(name, other(name)).get(name)!;
  const run = createOrgRun(fakeOrgHost({ sobject, sobjectNames: () => [...described.keys()], orgData, user: () => ({ id: ME, timeZone: 'GMT', locale: 'en_US' }) }));
  const { host } = fakeHost([widget], {}, { run, sobject });
  return { ...host, caller: { ...host.caller, classSharing: () => 'with' as const } };
}

it('is a gap for a partial save of more than 200 records, some of them refused for access', () => {
  const updated = (count: number) => {
    const rows = Array.from({ length: count }, (_, i): ApexObject => {
      const made = newSObject(widget);
      for (const [name, value] of Object.entries({ Id: idAt(i), Name: 'b' })) sobjectOf(made)!.fields.set(name.toLowerCase(), { name, value: string(value) });
      return made;
    });
    return saveChecked(orgOfStandardUser(), { verb: 'update', rows, allOrNone: false });
  };
  expect(updated(200).flatMap((r, i) => r.errors.map((e) => [i, e.code]))).toEqual([[0, 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY']]);
  expect(() => updated(201)).toThrow('a partial save of more than 200 records');
});
