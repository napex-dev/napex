// What the source's profiles and permission sets say of record types (cases dml/343, 503).

import { childText, childrenNamed, layerFiles, layerProfiles, parseXml, profileNameOf, type SObjectSchema, type SourceFolder } from '@napex/schema';
import type { RecordType, RecordTypeAccess } from '@napex/apex-model';

export interface VisibilityOfSource {
  profiles: ReadonlyMap<string, readonly { recordType: string; default: boolean }[]>;
  permissionSets: ReadonlyMap<string, readonly string[]>;
}

export function readRecordTypeVisibility(folders: readonly SourceFolder[]): VisibilityOfSource {
  const profiles = new Map(
    layerProfiles(folders, ['profile', 'retrievedProfile']).flatMap((p) => {
      const entries = p.entries('recordTypeVisibilities', 'recordType');
      if (p.name === 'Admin' && !entries.length) return [];
      const shown = entries.filter((e) => e.visible === 'true' && e.recordType);
      return [[profileNameOf(p.name), shown.map((e) => ({ recordType: e.recordType!.toLowerCase(), default: e.default === 'true' }))] as const];
    }),
  );
  const permissionSets = new Map<string, string[]>();
  for (const { file } of layerFiles(folders, ['permissionSet'])) {
    const name = decodeURIComponent(file.name).toLowerCase();
    for (const block of childrenNamed(parseXml(file.text()), 'recordTypeVisibilities')) {
      const recordType = childText(block, 'recordType');
      if (recordType && childText(block, 'visible') === 'true') permissionSets.set(name, [...(permissionSets.get(name) ?? []), recordType.toLowerCase()]);
    }
  }
  return { profiles, permissionSets };
}

export function withRecordTypeAccess(o: SObjectSchema, ofSource: readonly RecordType[] | undefined, seen: VisibilityOfSource, configured: readonly string[]): SObjectSchema {
  if (!ofSource?.length || !o.recordTypes) return o;
  const prefix = `${o.name}.`.toLowerCase();
  const local = (names: readonly string[]) => names.filter((n) => n.startsWith(prefix)).map((n) => n.slice(prefix.length));
  const profiles = Object.fromEntries(
    [...seen.profiles].map(([profile, shown]) => {
      const marked = local(shown.filter((s) => s.default).map((s) => s.recordType))[0];
      return [profile, { ...(marked && { default: marked }), visible: local(shown.map((s) => s.recordType)) }];
    }),
  );
  const permissionSets = Object.fromEntries([...seen.permissionSets].map(([name, types]) => [name, local(types)]));
  const access: RecordTypeAccess = { source: ofSource.map((r) => r.developerName.toLowerCase()), profiles, permissionSets, configured };
  return { ...o, recordTypeAccess: access };
}
