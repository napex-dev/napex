// Relationships from one custom metadata type to another: the source names the parent record, the org holds its Id (cases metadata/028-030).

import { newSObject, ref, setField, sobjectOf, string, findField, type FieldDescribe, type Value } from '@napex/apex-model';
import type { OrgRun } from './run/run-state.ts';

export function mdtTarget(f: FieldDescribe): string | undefined {
  const target = f.type === 'reference' ? f.referenceTo?.[0] : undefined;
  return target && /__mdt$/i.test(target) ? target : undefined;
}

export function mdtRecordNamed({ host }: OrgRun, target: string, name: string): { id: string; developerName: string } | undefined {
  const d = host.sobject(target);
  if (!d) return undefined;
  const wanted = name.toLowerCase();
  const rows = host.customMetadata(d.name);
  const row = rows.find((r) => String(r.QualifiedApiName).toLowerCase() === wanted) ?? rows.find((r) => String(r.DeveloperName).toLowerCase() === wanted);
  return row && typeof row.Id === 'string' ? { id: row.Id, developerName: String(row.DeveloperName) } : undefined;
}

export function mdtParent({ host }: OrgRun, target: string, developerName: string): Value {
  const parent = newSObject(host.sobject(target)!);
  const state = sobjectOf(parent)!;
  setField(state, findField(state.describe, 'DeveloperName')!, string(developerName));
  state.readOnly = true;
  return ref(parent);
}
