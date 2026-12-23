// A runtime with the standard library on a synthetic org, for tests (docs/explanation/design/project.md).

import type { OrgSchema, SObjectDescribe } from '@napex/plugin-api';
import { createRuntime, type Runtime } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';
import { syntheticSchema } from '../../plugin-api/test/org-kit.ts';

type RuntimeOptions = Parameters<typeof createRuntime>[0];

/** What a test states: objects, flows, any schema answer of its own (`org`), and any other input of createRuntime. */
export interface StatedOrg extends Partial<Omit<RuntimeOptions, 'orgTypes' | 'flows'>> {
  objects?: readonly SObjectDescribe[];
  org?: Partial<OrgSchema>;
  flows?: Iterable<NonNullable<RuntimeOptions['flows']> extends ReadonlyMap<string, infer F> ? F : never>;
}

export function orgRuntime({ objects, org, flows, ...options }: StatedOrg = {}): Runtime {
  return createRuntime({
    plugins: stdlib,
    orgTypes: syntheticSchema({ objects, ...org }),
    ...(flows && { flows: new Map([...flows].map((f) => [f.name.toLowerCase(), f])) }),
    ...options,
  });
}
