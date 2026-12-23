// What `napex check` finds in a project: the compile errors of `validate` and the missing metadata, what the source references that neither it nor the standard schema has (docs/explanation/design/project.md).

import { isAbsolute } from 'node:path';
import { shownPath } from './shownpath.ts';
import { NativeRegistry } from '@napex/runtime';
import { stdlib, visualforceComponentsOf } from '@napex/stdlib';
import { Checker, linkStubs, type MissingField, type NativeUse } from '@napex/types';
import { openProject, stubPlugins, userClasses, type OpenedProject, type ProjectFlags, type SourceUnit } from '@napex/project';
import { missingReferences } from './references.ts';
import { retrievedName } from './retrievable.ts';
import { rollupReferences } from './rollup-references.ts';
import { fieldItems } from './field-items.ts';
import { duplicateRuleHints, duplicateRuleMessage, type Hint } from './hints.ts';

/** The kinds of metadata a check can find missing. */
export type MissingKind = 'object' | 'field' | 'class' | 'label' | 'customPermission' | 'flow' | 'picklistValue' | 'recordType' | 'profile' | 'permissionSet' | 'globalValueSet';

/** One piece of missing metadata and the source files that reference it, relative to the project. */
export interface MissingItem {
  kind: MissingKind;
  /** `Account.Tier__c` for a field, `Account.Tier__c=gold` for a picklist value, the API name otherwise. */
  name: string;
  files: string[];
}

export interface Problem {
  message: string;
  loc: { file: string; line: number; col: number };
}

export interface CheckResult {
  files: number;
  /** Compile errors that are not a missing item. */
  problems: Problem[];
  missing: MissingItem[];
  /** What may be absent too and cannot be named; no part of the exit code. */
  hints: Hint[];
}

/** Opens the project around `folder` with the flags and checks it: the one place a command opens a project to check it. Throws what `openProject` throws (no sfdx project, an unreadable flag value). */
export function openAndCheck(folder: string, flags: ProjectFlags): { project: OpenedProject; result: CheckResult } {
  const project = openProject(folder, flags);
  return { project, result: checkProject(project) };
}

/** What the checker found in the project's source, before any of it is judged. */
export interface CheckedSource {
  files: number;
  problems: Problem[];
  missingFields: MissingField[];
  nativeUse: NativeUse;
}

/** Type checks every class and trigger. Reads only. */
export function checkSource(project: OpenedProject): CheckedSource {
  const natives = new NativeRegistry();
  for (const p of [...stdlib, visualforceComponentsOf(project.components), ...stubPlugins(project)]) natives.use(p);
  const classes = userClasses(project);
  linkStubs(classes, (q) => natives.qualifiedName(q));
  const checked = new Checker(classes, natives, { orgTypes: project.schema }).checkLoaded();
  const all: Problem[] = [...checked.problems];
  const fields: MissingField[] = [...checked.missingFields];
  const nativeUse = checked.nativeUse;
  for (const t of project.triggers) {
    if (!t.decl) continue;
    const result = new Checker(classes, natives, { types: checked.types, orgTypes: project.schema }).checkTrigger(t.decl);
    all.push(...result.problems);
    fields.push(...result.missingFields);
    nativeUse.uses += result.nativeUse.uses;
    nativeUse.unresolved += result.nativeUse.unresolved;
    nativeUse.missing.push(...result.nativeUse.missing);
  }
  const files = new Set([...classes.values()].map((c) => c.decl.loc.file)).size + project.triggers.filter((t) => t.decl).length;
  return { files, problems: all, missingFields: fields, nativeUse };
}

/** Type checks the project and finds the missing metadata. Reads only. */
export function checkProject(project: OpenedProject): CheckResult {
  const { files, problems: all, missingFields } = checkSource(project);
  return { files, ...missingMetadata(project, all, missingFields) };
}

/**
 * The metadata the source references and neither it nor the standard schema has, with the files referencing each; `problems` are the checker's, minus those that say an item is missing.
 * `reachedFields` are the fields the checker saw reached that the schema lacks: those a problem already reports are the same item. Items are sorted by kind and name.
 */
export function missingMetadata(project: OpenedProject, checkerProblems: Problem[], reachedFields: MissingField[] = []): { missing: MissingItem[]; problems: Problem[]; hints: Hint[] } {
  const shown = (file: string) => (isAbsolute(file) ? shownPath(project.base, file) : file);
  const found = new Map<string, MissingItem>();
  const add = (kind: MissingKind, name: string, file?: string) => {
    const item = found.get(`${kind}:${name.toLowerCase()}`) ?? { kind, name, files: [] };
    if (file && !item.files.includes(shown(file))) item.files.push(shown(file));
    found.set(`${kind}:${name.toLowerCase()}`, item);
  };
  const hints = new Map<string, Hint>();
  const hint = (h: Omit<Hint, 'files'>, file: string) => {
    const key = `${h.kind}:${h.object.toLowerCase()}`;
    const item = hints.get(key) ?? { ...h, files: [] };
    if (!item.files.includes(shown(file))) item.files.push(shown(file));
    hints.set(key, item);
  };

  const units = new Set<SourceUnit>([...project.classes.values(), ...project.triggers]);
  const have = sourceNamesOf(project);
  for (const r of missingReferences(project, units, have.flows)) add(r.kind, r.name, r.file);
  for (const r of rollupReferences(project)) {
    if (r.field) add('field', retrievedName(r.object, r.field), r.file);
    else add('object', r.object, r.file);
  }
  // After the record types above are listed: a RecordTypeId the schema lacks comes with them.
  const hasRecordType = (object: string) => [...found.keys()].some((k) => k.startsWith(`recordType:${object.toLowerCase()}.`));
  const rest = fieldItems(project, checkerProblems, reachedFields, units, { add, hasRecordType, hint });

  const problems: Problem[] = [];
  for (const p of rest) {
    const type = /^Invalid type: (?:Schema\.)?(\w+)$/.exec(p.message)?.[1];
    if (type) add(/__(c|e|mdt|x|b|r)$/i.test(type) ? 'object' : 'class', type, p.loc.file);
    else problems.push(p);
  }

  for (const unit of units) {
    if (unit.namespace) continue;
    const text = unit.source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (c) => c.replace(/[^\n]/g, ' '));
    for (const m of text.matchAll(/(?<![\w.])(?:System\.)?Label\.(\w+)(?:\.(\w+))?/g)) {
      const [, first, second] = m;
      if (first!.toLowerCase() === 'site' && second) continue; // the site templates' built-in labels: no retrieve returns them
      if (!project.labels.has(first!.toLowerCase()) && !(second && project.labels.has(`${first}.${second}`.toLowerCase()))) add('label', first!, unit.file);
    }
    for (const m of text.matchAll(/checkPermission\(\s*'(\w+)'/g)) if (!have.customPermissions.has(m[1]!.toLowerCase())) add('customPermission', m[1]!, unit.file);
    const flows = [...text.matchAll(/Flow\.Interview\.(?!createInterview\b)(\w+)/g), ...text.matchAll(/createInterview\(\s*'(\w+)'/g)];
    for (const m of flows) if (!have.flows.has(m[1]!.toLowerCase())) add('flow', m[1]!, unit.file);
    for (const m of text.matchAll(/new\s+(\w+)\s*\(([^)]*)\)/g)) {
      const fields = project.schema.sobject(m[1]!)?.fields;
      if (!fields) continue;
      for (const a of m[2]!.matchAll(/(\w+)\s*=\s*'([^']*)'/g)) {
        const f = fields.find((x) => x.name.toLowerCase() === a[1]!.toLowerCase());
        if (f?.restrictedPicklist && f.picklist && !f.picklist.some((v) => v.value === a[2])) add('picklistValue', `${retrievedName(m[1]!, f.name)}=${a[2]}`, unit.file);
      }
    }
  }
  for (const r of duplicateRuleHints(project)) hint({ kind: 'duplicateRule', object: r.object, message: duplicateRuleMessage(r.object) }, r.file);
  const order = (i: MissingItem) => `${i.kind}\0${i.name.toLowerCase()}`;
  return { missing: [...found.values()].sort((a, b) => (order(a) < order(b) ? -1 : 1)), problems, hints: [...hints.values()].sort((a, b) => (`${a.kind}${a.object}` < `${b.kind}${b.object}` ? -1 : 1)) };
}

/** The flows and custom permissions the source folders define, by lowercase name. */
function sourceNamesOf(project: OpenedProject): { flows: Set<string>; customPermissions: Set<string> } {
  const named = (kind: 'flow' | 'customPermission') => new Set(project.sources.flatMap(({ tree }) => tree.files(kind).map((f) => f.name.toLowerCase())));
  return { flows: named('flow'), customPermissions: named('customPermission') };
}

const PACKAGE_TYPES: Record<MissingKind, string> = {
  object: 'CustomObject',
  field: 'CustomField',
  class: 'ApexClass',
  label: 'CustomLabel',
  customPermission: 'CustomPermission',
  flow: 'Flow',
  picklistValue: 'CustomField',
  recordType: 'RecordType',
  profile: 'Profile',
  permissionSet: 'PermissionSet',
  globalValueSet: 'GlobalValueSet',
};

/** A package.xml retrieving the missing items; a picklist value is retrieved with its field. */
export function packageXml(missing: MissingItem[], apiVersion: string): string {
  const types = new Map<string, Set<string>>();
  for (const m of missing) {
    const type = PACKAGE_TYPES[m.kind];
    types.set(type, (types.get(type) ?? new Set()).add(m.kind === 'picklistValue' ? m.name.split('=')[0]! : m.name));
  }
  const body = [...types].sort(([a], [b]) => (a < b ? -1 : 1)).map(([type, names]) => `  <types>\n${[...names].sort().map((n) => `    <members>${n}</members>`).join('\n')}\n    <name>${type}</name>\n  </types>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Package xmlns="http://soap.sforce.com/2006/04/metadata">\n${body.join('\n')}\n  <version>${apiVersion}</version>\n</Package>\n`;
}
