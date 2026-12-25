// The org run's host for a test: no records, no triggers, the default user, and only what the test states.

import { ref, string, type ApexObject, type SObjectDescribe, type Value } from '@napex/apex-model';
import { itemsOf } from '@napex/apex-values';
import type { OrgHost } from '../src/records/index.ts';

const collection = (name: 'List' | 'Map', native: object): Value => ref({ type: { name, args: [] }, fields: new Map(), native } as ApexObject);

export function fakeOrgHost({ objects = [], ...stated }: Partial<OrgHost> & { objects?: readonly SObjectDescribe[] } = {}): OrgHost {
  const byName = new Map(objects.map((d) => [d.name.toLowerCase(), d]));
  return {
    sobject: (name) => byName.get(name.toLowerCase()),
    sobjectNames: () => [...byName.values()].map((d) => d.name),
    customMetadata: () => [],
    triggerNames: () => [],
    orgData: () => [],
    user: () => ({ timeZone: 'GMT', locale: 'en_US' }),
    idCounters: () => undefined,
    runningLive: () => false,
    copy: (v: Value) => v,
    textOf: (v) => String((v as { v: unknown }).v),
    sizeOf: (list) => itemsOf(list)?.length ?? 0,
    itemAt: (list, index) => itemsOf(list)?.[index] ?? null,
    listOf: (_type, records) => collection('List', { items: records.map(ref) }),
    mapOf: (_type, records) => {
      const entries = records.map(([id, r]) => ({ key: string(id), value: ref(r) }));
      return collection('Map', { store: { entries: () => entries } });
    },
    newObject: (type, native) => ref({ type, fields: new Map(), native } as ApexObject),
    ...stated,
  };
}
