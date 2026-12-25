// What a check finds in a project: the compile errors of `validate` and the missing metadata, what the source references that neither it nor the standard schema has (docs/explanation/design/project.md).

import { isAbsolute, relative } from 'node:path';
import { NativeRegistry } from '@napex/apex-interpreter';
import { Checker, type MissingField, type NativeUse } from '@napex/apex-type-checker';
import { slashed } from '@napex/schema';
import { openProject, userClasses, withoutComments, type OpenedProject, type ProjectFlags, type SourceUnit } from '../open/index.ts';
import { missingReferences } from './references.ts';
import { projectClasses } from '../run/index.ts';
import { retrievedName, type MissingItem, type MissingKind, type Problem } from './retrievable.ts';
import { rollupReferences } from './rollup-references.ts';
import { fieldItems } from './field-items.ts';
import { duplicateRuleHints, duplicateRuleMessage, type Hint } from './hints.ts';

export interface CheckResult {
  files: number;
  problems: Problem[];
  missing: MissingItem[];
  hints: Hint[];
}

export function openAndCheck(folder: string, flags: ProjectFlags): { project: OpenedProject; result: CheckResult } {
  const project = openProject(folder, flags);
  return { project, result: checkOpened(project) };
}

export interface CheckedSource {
  files: number;
  problems: Problem[];
  missingFields: MissingField[];
  nativeUse: NativeUse;
}

export function checkSource(project: OpenedProject): CheckedSource {
  const natives = new NativeRegistry();
  for (const p of projectClasses(project)) natives.use(p);
  const classes = userClasses(project, (q) => natives.qualifiedName(q));
  const checked = new Checker(classes, natives, { orgTypes: project.schema }).checkLoaded();
  const unparsed = [...new Set(project.classes.values()), ...project.triggers].filter((u) => u.parseError);
  const all: Problem[] = unparsed.flatMap((u) => u.parseError!.errors.map(({ line, col, message }) => ({ message, loc: { file: u.file, line, col } })));
  all.push(...checked.problems);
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
  const files = new Set([...classes.values()].map((c) => c.decl.loc.file)).size + project.triggers.filter((t) => t.decl).length + unparsed.length;
  return { files, problems: all, missingFields: fields, nativeUse };
}

export function checkOpened(project: OpenedProject): CheckResult {
  const { files, problems: all, missingFields } = checkSource(project);
  return { files, ...missingMetadata(project, all, missingFields) };
}

function missingMetadata(project: OpenedProject, checkerProblems: Problem[], reachedFields: MissingField[] = []): { missing: MissingItem[]; problems: Problem[]; hints: Hint[] } {
  const shown = (file: string) => (isAbsolute(file) ? slashed(relative(project.base, file)) : file);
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
    const text = withoutComments(unit.source);
    for (const m of text.matchAll(/(?<![\w.])(?:System\.)?Label\.(\w+)(?:\.(\w+))?/g)) {
      const [, first, second] = m;
      if (first!.toLowerCase() === 'site' && second) continue;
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

const WRITTEN_BY_CHECK = '<?xml version="1.0" encoding="UTF-8"?>\n<!-- written by napex check: a later run overwrites or removes it -->\n';

export const writtenByCheck = (content: string): boolean => content.startsWith(WRITTEN_BY_CHECK);

export function packageXml(missing: MissingItem[], apiVersion: string): string {
  const types = new Map<string, Set<string>>();
  for (const m of missing) {
    const type = PACKAGE_TYPES[m.kind];
    types.set(type, (types.get(type) ?? new Set()).add(m.kind === 'picklistValue' ? m.name.split('=')[0]! : m.name));
  }
  const body = [...types].sort(([a], [b]) => (a < b ? -1 : 1)).map(([type, names]) => `  <types>\n${[...names].sort().map((n) => `    <members>${n}</members>`).join('\n')}\n    <name>${type}</name>\n  </types>`);
  return `${WRITTEN_BY_CHECK}<Package xmlns="http://soap.sforce.com/2006/04/metadata">\n${body.join('\n')}\n  <version>${apiVersion}</version>\n</Package>\n`;
}
