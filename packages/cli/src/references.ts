// What `napex check` finds by reading source text: the record types, profiles, permission sets and subflows that source asks for by name and neither it nor a new org has.

import { layerFiles, type SourceFile, type SourceTree } from '@napex/mirror';
import type { OpenedProject, SourceUnit } from '@napex/project';
import { RUNNING_USER_ID } from '@napex/stdlib';

/** What a reference asks for: the kind, its name (`Account.Ghost_RT` for a record type) and the file that asks. */
export interface Reference {
  kind: 'recordType' | 'profile' | 'permissionSet' | 'flow' | 'globalValueSet';
  name: string;
  file: string;
}

/** The text of a unit with comments blanked, string literals kept: the names asked for are in them. */
const withoutComments = (source: string): string => source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (c) => c.replace(/[^\n]/g, ' '));

/** The values of `Name = 'a'` and `Name IN ('a', 'b')` in `text`: the literals a SOQL condition compares a name with. */
function comparedWith(text: string, field: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(new RegExp(`\\b${field}\\s*(?:=\\s*'([^']*)'|(?:IN|in)\\s*\\(([^)]*)\\))`, 'g'))) {
    if (m[1] !== undefined) out.push(m[1]);
    else for (const lit of m[2]!.matchAll(/'([^']*)'/g)) out.push(lit[1]!);
  }
  return out;
}

/** The record types of Apex and SOQL text: `getRecordTypeInfosByDeveloperName().get('X')`, `RecordType.DeveloperName = 'X'`, and `FROM RecordType WHERE DeveloperName = 'X' AND SobjectType = 'Obj'`. */
export function recordTypeReferences(text: string): { object: string; name: string }[] {
  const out: { object: string; name: string }[] = [];
  const byName = /(?:SObjectType\.(\w+)|\b(\w+)\.SObjectType)(?:\.getDescribe\(\))?\.getRecordTypeInfosByDeveloperName\(\)\s*\.get\(\s*'(\w+)'\s*\)/gi;
  for (const m of text.matchAll(byName)) out.push({ object: m[1] ?? m[2]!, name: m[3]! });
  for (const q of text.matchAll(/\[\s*SELECT\b[^\]]*\]/gi)) {
    const query = q[0];
    const from = /\bFROM\s+(\w+)/i.exec(query)?.[1];
    if (!from) continue;
    if (/^recordtype$/i.test(from)) {
      const objects = comparedWith(query, 'SobjectType');
      // Only a query that names both the type and its object is read: a name alone could be any object's.
      if (objects.length === 1) for (const name of comparedWith(query, 'DeveloperName')) out.push({ object: objects[0]!, name });
    } else {
      for (const name of comparedWith(query, 'RecordType\\.DeveloperName')) out.push({ object: from, name });
    }
  }
  return out;
}

/** The profile and permission set names a SOQL condition compares: `FROM Profile WHERE Name = 'X'`, `Profile.Name = 'X'`, `FROM PermissionSet WHERE Name IN (..)`, `PermissionSet.Name = 'X'`. */
export function setupNameReferences(text: string): { kind: 'profile' | 'permissionSet'; name: string }[] {
  const out: { kind: 'profile' | 'permissionSet'; name: string }[] = [];
  for (const q of text.matchAll(/\[\s*SELECT\b[^\]]*\]/gi)) {
    const query = q[0];
    const from = /\bFROM\s+(\w+)/i.exec(query)?.[1]?.toLowerCase();
    if (from === 'profile') for (const name of comparedWith(query, 'Name')) out.push({ kind: 'profile', name });
    if (from === 'permissionset') for (const name of comparedWith(query, 'Name')) out.push({ kind: 'permissionSet', name });
    for (const name of comparedWith(query, 'Profile\\.Name')) out.push({ kind: 'profile', name });
    for (const name of comparedWith(query, 'PermissionSet\\.Name')) out.push({ kind: 'permissionSet', name });
  }
  return out;
}

/** The names the project has of a setup object: its setup records (built in, from source), by the column that names them. */
function setupNames(project: OpenedProject, sobject: string, column: string): Set<string> {
  const rows = project.setupRecords(RUNNING_USER_ID).find((s) => s.sobject === sobject)?.rows ?? [];
  return new Set(rows.map((r) => String(r[column]).toLowerCase()));
}

/** The flows the project's flow files start as subflows (`<flowName>`), with the file that does: of a flow in two folders, the file a run reads. */
function subflowReferences(project: OpenedProject): Reference[] {
  const flows = [...layerFiles(project.sources.filter((s) => !s.namespace), ['flow']), ...project.sources.filter((s) => s.namespace).flatMap((s) => layerFiles([s], ['flow']))];
  return flows.flatMap(({ file }) => [...file.text().matchAll(/<flowName>([^<]+)<\/flowName>/g)].map((m): Reference => ({ kind: 'flow', name: m[1]!.trim(), file: file.path })));
}

/** The field files of a source folder, and its Metadata API `.object` files, which hold their fields. */
const fieldFiles = (tree: SourceTree): SourceFile[] => tree.objects().flatMap((o) => (o.retrieved ? [o.retrieved] : [...o.fields]));

/** The global value sets the project's fields name in `<valueSetName>`, with the file that does, and those its folders define (by lowercase name). */
function globalValueSetReferences(project: OpenedProject): { asked: Reference[]; defined: Set<string> } {
  const asked = project.sources.flatMap(({ tree }) =>
    fieldFiles(tree).flatMap((file) => [...file.text().matchAll(/<valueSetName>([^<]+)<\/valueSetName>/g)].map((m): Reference => ({ kind: 'globalValueSet', name: m[1]!.trim(), file: file.path }))),
  );
  const defined = new Set(project.sources.flatMap(({ tree }) => tree.files('globalValueSet').map((f) => f.name.toLowerCase())));
  return { asked, defined };
}

/** Every record type, profile, permission set and subflow the project's source asks for that neither the project nor a new org has. */
export function missingReferences(project: OpenedProject, units: Iterable<SourceUnit>, flows: Set<string>): Reference[] {
  const found: Reference[] = [];
  const profiles = setupNames(project, 'Profile', 'Name');
  const permissionSets = setupNames(project, 'PermissionSet', 'Name');
  for (const unit of units) {
    if (unit.namespace) continue;
    const text = withoutComments(unit.source);
    for (const r of recordTypeReferences(text)) {
      const d = project.schema.sobject(r.object);
      if (!d || d.partial || d.missingFromStandard) continue;
      if (!(d.recordTypes ?? []).some((t) => !t.master && t.developerName.toLowerCase() === r.name.toLowerCase())) found.push({ kind: 'recordType', name: `${d.name}.${r.name}`, file: unit.file });
    }
    for (const r of setupNameReferences(text)) {
      if (!(r.kind === 'profile' ? profiles : permissionSets).has(r.name.toLowerCase())) found.push({ kind: r.kind, name: r.name, file: unit.file });
    }
  }
  for (const r of subflowReferences(project)) if (!flows.has(r.name.toLowerCase())) found.push(r);
  const sets = globalValueSetReferences(project);
  for (const r of sets.asked) if (!sets.defined.has(r.name.toLowerCase())) found.push(r);
  return found;
}
