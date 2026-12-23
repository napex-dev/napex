// Repository checks over the platform layer (docs/explanation/design/saves.md): that its tables have the standard shape and name cases that exist (each one case), that the cases its code names are in its table, once, that no plan's probe predates a phase of the standard plan, and that every plan's differences touch only fields their org variant's mirror has. Each returns the problems, one line each; none is a test of what a plan does.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStandardSchema, type MirrorStore } from '@napex/mirror';
import type { SObjectDescribe } from '@napex/plugin-api';
import { standardPlan, type ObjectPlans, type PlatformFamily, type SavePlan } from '@napex/stdlib';
import type { Case } from './index.ts';
import { CONFORMANCE_API_VERSION } from './schema.ts';
import { VARIANTS_DIR, variantSettings } from './variants.ts';

/** Where the platform layer's files are. */
export const PLATFORM_DIR = fileURLToPath(new URL('../../stdlib/src/platform', import.meta.url));

/** A platform layer file: its path and its text. */
export interface PlatformFile {
  path: string;
  text: string;
}

/** The family files of the platform layer (every file but the index). */
export function platformFiles(dir = PLATFORM_DIR): PlatformFile[] {
  return readdirSync(dir)
    .filter((n) => n.endsWith('.ts') && n !== 'index.ts')
    .sort()
    .map((n) => ({ path: join(dir, n), text: readFileSync(join(dir, n), 'utf8') }));
}

/** The case a table row names: backticks, and the `-`/`none` a row without one writes, are not part of it. */
const caseName = (cell: string) => cell.replace(/`/g, '').trim();

/**
 * The cases a file's opening table names. The table is the `|` rows in the comment at the top of the file, before its first
 * statement; columns are behaviour, phase, org setting, case, documentation. A cell may list several cases, comma-separated.
 */
export function tableCases(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split('\n')) {
    if (/^\s*(import|export)\b/.test(line)) break;
    const row = line.replace(/^\s*(\/\/+|\/\*+|\*+\/?)\s?/, '').trim();
    if (!row.startsWith('|')) continue;
    const cells = row.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    if (cells.every((c) => /^:?-+:?$/.test(c)) || /^case/i.test(cells[3] ?? '')) continue;
    out.push(...(cells[3] ?? '').split(',').map(caseName).filter(Boolean));
  }
  return out;
}

/** The case a name points to: its id, with or without the extension, or the folder and number it starts with (`dml/141`). */
const findAll = (cases: readonly Case[], name: string) => {
  // A full id names one case, even if it is also the start of another's.
  const exact = cases.filter((c) => c.id === name || c.id.replace(/\.(apex|cls)$/, '') === name);
  return exact.length ? exact : cases.filter((c) => c.id.startsWith(`${name}-`));
};
const find = (cases: readonly Case[], name: string) => findAll(cases, name)[0];

/** The rows of platform layer tables that name a case that does not exist, or a number that is more than one case. */
export function missingTableCases(files: readonly PlatformFile[], cases: readonly Case[]): string[] {
  return files.flatMap((f) =>
    tableCases(f.text).flatMap((name) => {
      const found = findAll(cases, name);
      if (!found.length) return [`${f.path}: the table names case ${name}, which does not exist`];
      return found.length > 1 ? [`${f.path}: the table names ${name}, which is more than one case: ${found.map((c) => c.id.replace(/\.(apex|cls)$/, '')).join(', ')}`] : [];
    }),
  );
}

const TABLE_HEADER = ['Behaviour', 'Phase', 'Org setting', 'Case', 'Documentation'];

/** The comment at the top of a file, before its first statement, as lines without their comment marks. */
const opening = (text: string): string[] => {
  const out: string[] = [];
  for (const line of text.split('\n')) {
    if (/^\s*(import|export|const|function)\b/.test(line)) break;
    out.push(line.replace(/^\s*(\/\/+|\/\*+|\*+\/?)\s?/, '').trim());
  }
  return out;
};

/** The files whose opening line is not `Platform layer, family X: ...`, or whose table lacks the standard header or the `| --- |` separator under it. */
export function tableShapeProblems(files: readonly PlatformFile[]): string[] {
  return files.flatMap((f) => {
    const lines = opening(f.text);
    const rows = lines.filter((l) => l.startsWith('|'));
    const cells = (row: string | undefined) => (row ?? '').replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    const problems: string[] = [];
    if (!/^Platform layer, family [^:]+: /.test(lines[0] ?? '')) problems.push(`${f.path}: the opening line is not \`Platform layer, family <name>: <what it does>\``);
    if (cells(rows[0]).join('|') !== TABLE_HEADER.join('|')) problems.push(`${f.path}: the table header is not ${TABLE_HEADER.join(' | ')}`);
    if (!cells(rows[1]).every((c) => /^:?-+:?$/.test(c))) problems.push(`${f.path}: the table has no \`| --- |\` separator under its header`);
    return problems;
  });
}

/**
 * The case names a family file writes in code (a plan probe, a plain verb's case): each must be in the file's table, and each is written once,
 * in a constant, so the table and the plans cannot drift apart.
 */
export function caseNameProblems(files: readonly PlatformFile[], cases: readonly Case[]): string[] {
  return files.flatMap((f) => {
    const inTable = new Set(tableCases(f.text).flatMap((name) => findAll(cases, name).map((c) => c.id)));
    const body = f.text.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    // Counted by the case a name points to, so `dml/001` and `dml/001-x.apex` are one.
    const written = new Map<string, { name: string; times: number; found: Case[] }>();
    for (const m of body.matchAll(/'([a-z]+\/\d+[^'\s]*)'/g)) {
      const found = findAll(cases, m[1]!);
      const key = found.length === 1 ? found[0]!.id : m[1]!;
      written.set(key, { name: m[1]!, times: (written.get(key)?.times ?? 0) + 1, found });
    }
    return [...written.values()].flatMap(({ name, times, found }) => [
      ...(found.length && found.every((c) => !inTable.has(c.id)) ? [`${f.path}: the code names case ${name}, which is not in the table`] : []),
      ...(times > 1 ? [`${f.path}: the case ${name} is written ${times} times; name it once, in a constant`] : []),
    ]);
  });
}

/** What a plan probe case says about the standard plan it was recorded against: `// standard: a, b, c`, the names of its phases. */
export function recordedStandardPlan(source: string): string[] | undefined {
  for (const line of source.split('\n')) {
    const text = line.trim();
    if (text && !text.startsWith('//')) break;
    const m = /^\/\/\s*standard\s*:\s*(.*)$/i.exec(text);
    if (m) return m[1]!.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return undefined;
}

/** Every plan of the layer that is a plan (not a plain verb), with where it is: the plans of its objects, and the plans of the records they create. */
function plansOf(layer: readonly PlatformFamily[]): { where: string; entry: ObjectPlans; plan: SavePlan }[] {
  return layer.flatMap((f) => [
    ...f.objects.flatMap((entry) =>
      Object.entries(entry.plans).flatMap(([kind, plan]) => (plan && !('plain' in plan) ? [{ where: `${f.family}: ${entry.object} ${kind}`, entry, plan }] : [])),
    ),
    ...(f.created ?? []).flatMap((c) =>
      Object.entries(c.plans).flatMap(([kind, plan]) => (plan ? [{ where: `${f.family}: ${c.object} created by ${c.by} ${kind}`, entry: { object: c.object, plans: {} }, plan }] : [])),
    ),
  ]);
}

/** The objects of a mirror an entry's plans are for: the one it names, or for a group, every object whose describe it matches. */
function objectsOf(mirror: MirrorStore, entry: ObjectPlans): { name: string; fields: Set<string> }[] {
  // The mirror lists some objects without a describe file of their own; they have no fields to match or check.
  const described = (n: string) => {
    try {
      return mirror.object(n) as unknown as SObjectDescribe;
    } catch {
      return undefined;
    }
  };
  const names = entry.matches ? mirror.sobjectNames().filter((n) => described(n) && entry.matches!(described(n)!)) : [entry.object];
  return names.map((name) => ({ name, fields: new Set((mirror.object(name)?.fields ?? []).map((f) => f.name.toLowerCase())) }));
}

/**
 * The plans whose plan probe was recorded before a phase was added to the standard plan, or whose probe is missing or records
 * no standard plan. Such a plan inherits a phase nothing recorded: record the probe again. A plan that names no probe is listed too: a verb
 * that is no plan (`{ plain: '<case>' }`) needs none.
 */
export function stalePlanProbes(layer: readonly PlatformFamily[], cases: readonly Case[]): string[] {
  return plansOf(layer).flatMap(({ where, plan }) => {
    if (!plan.probeCase) return [`${where}: names no plan probe (pinnedBy), so nothing says what the org runs`];
    const probe = find(cases, plan.probeCase);
    if (!probe) return [`${where}: its plan probe ${plan.probeCase} does not exist`];
    const recorded = recordedStandardPlan(readFileSync(probe.path, 'utf8'));
    if (!recorded) return [`${where}: its plan probe ${probe.id} has no \`// standard:\` header, so it is not known which phases it was recorded with`];
    const added = standardPlan.filter((name) => !recorded.includes(name));
    return added.length ? [`${where}: its plan probe ${probe.id} was recorded before ${added.join(', ')} joined the standard plan`] : [];
  });
}

/** The names of the org variants: the scratch-defs of the repository. */
export function variantNames(dir = VARIANTS_DIR): string[] {
  return existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.scratch-def.json')).map((n) => n.replace(/\.scratch-def\.json$/, '')).sort() : [];
}

/**
 * Builds every plan under each org variant's settings and lists each field an applied difference touches that is not in that
 * variant's standard schema: a difference touching `PersonContactId` without `when: 'personAccounts'` fails under the default variant.
 */
export function planFieldProblems(layer: readonly PlatformFamily[], variants: readonly string[] = variantNames(), mirrorFor: (name: string) => MirrorStore = (name) => openStandardSchema(CONFORMANCE_API_VERSION, name)): string[] {
  return variants.flatMap((variant) => {
    const settings = variantSettings(variant);
    const mirror = mirrorFor(variant);
    return plansOf(layer).flatMap(({ where, entry, plan }) =>
      objectsOf(mirror, entry).flatMap(({ name, fields }) =>
        plan.differences
          .filter((d) => !d.when || settings[d.when] === true)
          .flatMap((d) => d.touches.filter((field) => !fields.has(field.toLowerCase())).map((field) => `${where}: under variant ${variant} a difference touches ${name}.${field}, which its mirror lacks${d.when ? '' : ` (it needs no org setting; should it have when?)`}`)),
      ),
    );
  });
}
