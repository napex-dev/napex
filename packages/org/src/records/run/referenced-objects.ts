// Objects a reference field names that the schema has no file for (User points at the Tooling object IDEWorkspace): their describe knows the name and nothing else (case describe/130).

import type { SObjectDescribe } from '@napex/apex-model';
import type { OrgRun } from './run-state.ts';

export function noteReferenced(run: OrgRun, targets: readonly string[]): void {
  for (const t of targets) if (!run.host.sobject(t)) run.referencedObjects.add(t.toLowerCase());
}

export function referencedOnly(run: OrgRun, name: string | undefined): SObjectDescribe | undefined {
  return name && run.referencedObjects.has(name.toLowerCase()) ? { name, fields: [] } : undefined;
}
