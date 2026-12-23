// Objects a reference field names that the schema has no file for (User points at the Tooling object IDEWorkspace): their describe knows the name and nothing else (case describe/130).

import type { NativeContext, SObjectDescribe } from '@napex/plugin-api';

const KEY = {};
const names = (ctx: NativeContext): Set<string> => ctx.runState(KEY, () => new Set<string>());

/** Notes the targets of a reference field; those the schema lacks can still be described by name. */
export function noteReferenced(ctx: NativeContext, targets: readonly string[]): void {
  for (const t of targets) if (!ctx.sobject(t)) names(ctx).add(t.toLowerCase());
}

/** The describe of an object only a reference field named: its name and no fields. Undefined for any other name. */
export function referencedOnly(ctx: NativeContext, name: string | undefined): SObjectDescribe | undefined {
  return name && names(ctx).has(name.toLowerCase()) ? { name, fields: [] } : undefined;
}
