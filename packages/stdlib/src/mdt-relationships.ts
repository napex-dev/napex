// Relationships from one custom metadata type to another: the source names the parent record, the org holds its Id (cases metadata/028-030).

import { newSObject, ref, setField, sobjectOf, string, findField, type FieldDescribe, type NativeContext, type Value } from '@napex/plugin-api';

/** The custom metadata type a field relates to, if it is such a relationship. */
export function mdtTarget(f: FieldDescribe): string | undefined {
  const target = f.type === 'reference' ? f.referenceTo?.[0] : undefined;
  return target && /__mdt$/i.test(target) ? target : undefined;
}

/** The Id of the record of `target` the source names, by DeveloperName or with its namespace in front. */
export function mdtRecordNamed(ctx: NativeContext, target: string, name: string): { id: string; developerName: string } | undefined {
  const d = ctx.sobject(target);
  if (!d) return undefined;
  const wanted = name.toLowerCase();
  const rows = ctx.customMetadata(d.name);
  const row = rows.find((r) => String(r.QualifiedApiName).toLowerCase() === wanted) ?? rows.find((r) => String(r.DeveloperName).toLowerCase() === wanted);
  return row && typeof row.Id === 'string' ? { id: row.Id, developerName: String(row.DeveloperName) } : undefined;
}

/** The parent a record from getInstance or getAll has: its DeveloperName and nothing else (case metadata/028). */
export function mdtParent(ctx: NativeContext, target: string, developerName: string): Value {
  const parent = newSObject(ctx.sobject(target)!);
  const state = sobjectOf(parent)!;
  setField(state, findField(state.describe, 'DeveloperName')!, string(developerName));
  state.readOnly = true;
  return ref(parent);
}
