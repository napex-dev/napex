// The running user's default record types: the `recordTypeVisibilities` of the Admin profile (the System Administrator, which the running user holds) that are marked default, by object (case dml/343).

import { childText, childrenNamed, layerFiles, layerProfiles, parseXml, type SObjectSchema, type SourceFolder } from '@napex/mirror';
import type { RecordType } from '@napex/plugin-api';

/**
 * The default record type of each object the Admin profile of the source folders names, as lowercase object to lowercase developer name.
 * The profile is the one deploying the folders leaves (`layerProfiles`); an entry that marks a record type default takes the object's default over.
 */
export function readProfileRecordTypeDefaults(folders: readonly SourceFolder[]): Map<string, string> {
  const out = new Map<string, string>();
  const admin = layerProfiles(folders, ['profile', 'retrievedProfile']).find((p) => p.name === 'Admin');
  for (const entry of admin?.entries('recordTypeVisibilities', 'recordType') ?? []) {
    const name = entry.recordType ?? '';
    const dot = name.indexOf('.');
    if (dot <= 0) continue;
    const object = name.slice(0, dot).toLowerCase();
    const recordType = name.slice(dot + 1).toLowerCase();
    if (entry.default === 'true') out.set(object, recordType);
    else if (out.get(object) === recordType) out.delete(object);
  }
  return out;
}

/**
 * The record types the running user can use, as lowercase `object.developername`: those the Admin profile of the source folders makes visible, and those of
 * the permission sets the user holds. A record type of source that neither names is not assigned, as the org leaves a deployed one (case dml/503).
 * Undefined when the Admin profile says nothing of any record type: a permission set adds to what the profile gives, so the sets alone, as of a retrieve that
 * left the profile's entries out, do not say what the org assigns.
 */
export function readAssignedRecordTypes(folders: readonly SourceFolder[], permissionSets: readonly string[] = []): Set<string> | undefined {
  const out = new Set<string>();
  const add = (entry: Record<string, string | undefined>) => {
    if (entry.visible === 'true' && entry.recordType) out.add(entry.recordType.toLowerCase());
  };
  const ofProfile = layerProfiles(folders, ['profile', 'retrievedProfile']).find((p) => p.name === 'Admin')?.entries('recordTypeVisibilities', 'recordType') ?? [];
  ofProfile.forEach(add);
  const held = new Set(permissionSets.map((n) => n.toLowerCase()));
  for (const { file } of layerFiles(folders, ['permissionSet'])) {
    if (!held.has(decodeURIComponent(file.name).toLowerCase())) continue;
    for (const block of childrenNamed(parseXml(file.text()), 'recordTypeVisibilities')) add({ recordType: childText(block, 'recordType'), visible: childText(block, 'visible') });
  }
  return ofProfile.length ? out : undefined;
}

/** The object with its record types of source that the running user is not assigned, or may not be, marked so; those of the platform itself are left. */
export function withAssignment(o: SObjectSchema, ofSource: readonly RecordType[] | undefined, assigned: ReadonlySet<string> | undefined): SObjectSchema {
  const deployed = new Set(ofSource?.map((r) => r.developerName.toLowerCase()));
  if (!deployed.size || !o.recordTypes) return o;
  const marked = o.recordTypes.map((r): RecordType => {
    const name = r.developerName.toLowerCase();
    if (r.master || !deployed.has(name) || assigned?.has(`${o.name}.${name}`.toLowerCase())) return r;
    return assigned ? { ...r, unassigned: true } : { ...r, unstated: true };
  });
  return { ...o, recordTypes: marked };
}

/** The object with the record type the profile names as the running user's default: that type is the default, the Master record type no longer is. */
export function withProfileDefault(o: SObjectSchema, developerName: string | undefined): SObjectSchema {
  if (!developerName || !o.recordTypes?.some((r) => r.developerName.toLowerCase() === developerName)) return o;
  const marked = o.recordTypes.map((r): RecordType => {
    const { default: _was, ...rest } = r;
    return r.developerName.toLowerCase() === developerName ? { ...rest, default: true } : rest;
  });
  return { ...o, recordTypes: marked };
}
