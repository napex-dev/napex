// The synthetic org for tests: a made-up schema, or the context a native method is handed, built from only what the test states (docs/explanation/design/project.md).

import { unreadSettings, type NativeContext, type OrgSchema, type SObjectDescribe } from '@napex/plugin-api';

/** What a test states of its org: its objects, and any answer of the schema or the context it gives itself. */
export type Stated<T> = Partial<T> & { objects?: readonly SObjectDescribe[] };

/** Looks up what `objects` states, by name in any case; of two with one name the later wins. */
function lookup(objects: readonly SObjectDescribe[]) {
  const byName = new Map(objects.map((d) => [d.name.toLowerCase(), d]));
  return {
    sobject: (name: string) => byName.get(name.toLowerCase()),
    sobjectNames: () => [...byName.values()].map((d) => d.name),
    sobjectByKeyPrefix: (prefix: string) => [...byName.values()].find((d) => d.keyPrefix === prefix),
  };
}

/** An org schema that knows the stated objects and nothing else; every type name may exist, and no org setting is read. */
export function syntheticSchema({ objects = [], ...stated }: Stated<OrgSchema> = {}): OrgSchema {
  return {
    mayBeType: () => true,
    ...lookup(objects),
    customMetadata: () => [],
    orgDomain: () => undefined,
    orgSettings: unreadSettings,
    cachePartitions: () => [],
    ...stated,
  };
}

/** A native context that answers only for the stated objects and members: whatever else the code under test asks of it is not there. */
export function nativeContext({ objects = [], ...stated }: Stated<NativeContext> = {}): NativeContext {
  return { loc: undefined, orgSettings: unreadSettings, sobject: lookup(objects).sobject, ...stated } as NativeContext;
}
