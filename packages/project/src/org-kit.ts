// A runtime on a stated org with the ports connected, for tests (docs/explanation/design/project.md).

import type { OrgSchema, SObjectDescribe } from '@napex/apex-model';
import { syntheticSchema } from '@napex/apex-model/org-kit';
import { builtInClasses } from '@napex/apex-classes';
import { createRuntime, type Runtime } from '@napex/apex-interpreter';
import { connectedPorts } from './run/index.ts';

type RuntimeOptions = Parameters<typeof createRuntime>[0];

interface StatedOrg extends Partial<Omit<RuntimeOptions, 'orgTypes'>> {
  objects?: readonly SObjectDescribe[];
  org?: Partial<OrgSchema>;
}

export function orgRuntime({ objects, org, ...options }: StatedOrg = {}): Runtime {
  return createRuntime({ nativeClasses: builtInClasses, ...connectedPorts(), orgTypes: syntheticSchema({ objects, ...org }), ...options });
}
