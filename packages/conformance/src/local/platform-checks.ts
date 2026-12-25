// Repository checks over the platform layer (docs/explanation/design/saves.md): that its tables have the standard shape and name cases that exist (each one case), that the cases its code names are in its table, once, that no plan's probe predates a phase of the standard plan, and that every plan's differences touch only fields their org variant's schema has. Each returns the problems, one line each; none is a test of what a plan does.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStandardSchema, type SchemaStore } from '@napex/schema';
import type { SObjectDescribe } from '@napex/apex-model';
import { OWN_PHASES, standardPlan, type ObjectPlans, type PlatformFamily, type SavePlan } from '@napex/org/saving';
import type { Case } from '../case.ts';
import { CONFORMANCE_API_VERSION } from './schema.ts';
import { VARIANTS_DIR, variantSettings } from '../scratch-orgs/variants.ts';

const PLATFORM_DIR = fileURLToPath(new URL('../../../org/src/saving/objects', import.meta.url));

export interface PlatformFile {
  path: string;
  text: string;
}

export function platformFiles(dir = PLATFORM_DIR): PlatformFile[] {
  return readdirSync(dir)
    .filter((n) => n.endsWith('.ts') && !n.endsWith('.test.ts') && n !== 'index.ts')
    .sort()
    .map((n) => ({ path: join(dir, n), text: readFileSync(join(dir, n), 'utf8') }));
}

const caseName = (cell: string) => cell.replace(/`/g, '').trim();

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

const findAll = (cases: readonly Case[], name: string) => {
  const exact = cases.filter((c) => c.id === name || c.id.replace(/\.(apex|cls)$/, '') === name);
  return exact.length ? exact : cases.filter((c) => c.id.startsWith(`${name}-`));
};
const find = (cases: readonly Case[], name: string) => findAll(cases, name)[0];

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

const opening = (text: string): string[] => {
  const out: string[] = [];
  for (const line of text.split('\n')) {
    if (/^\s*(import|export|const|function)\b/.test(line)) break;
    out.push(line.replace(/^\s*(\/\/+|\/\*+|\*+\/?)\s?/, '').trim());
  }
  return out;
};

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

export function caseNameProblems(files: readonly PlatformFile[], cases: readonly Case[]): string[] {
  return files.flatMap((f) => {
    const inTable = new Set(tableCases(f.text).flatMap((name) => findAll(cases, name).map((c) => c.id)));
    const body = f.text.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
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

function recordedStandardPlan(source: string): string[] | undefined {
  for (const line of source.split('\n')) {
    const text = line.trim();
    if (text && !text.startsWith('//')) break;
    const m = /^\/\/\s*standard\s*:\s*(.*)$/i.exec(text);
    if (m) return m[1]!.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return undefined;
}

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

function objectsOf(schema: SchemaStore, entry: ObjectPlans): { name: string; fields: Set<string> }[] {
  const described = (n: string) => {
    try {
      return schema.sobject(n) as unknown as SObjectDescribe;
    } catch {
      return undefined;
    }
  };
  const names = entry.matches ? schema.sobjectNames().filter((n) => described(n) && entry.matches!(described(n)!)) : [entry.object];
  return names.map((name) => ({ name, fields: new Set((schema.sobject(name)?.fields ?? []).map((f) => f.name.toLowerCase())) }));
}

export function stalePlanProbes(layer: readonly PlatformFamily[], cases: readonly Case[]): string[] {
  return plansOf(layer).flatMap(({ where, plan }) => {
    if (!plan.probeCase) return [`${where}: names no plan probe (pinnedBy), so nothing says what the org runs`];
    const probe = find(cases, plan.probeCase);
    if (!probe) return [`${where}: its plan probe ${plan.probeCase} does not exist`];
    const recorded = recordedStandardPlan(readFileSync(probe.path, 'utf8'));
    if (!recorded) return [`${where}: its plan probe ${probe.id} has no \`// standard:\` header, so it is not known which phases it was recorded with`];
    const added = standardPlan.filter((name) => !OWN_PHASES.includes(name) && !recorded.includes(name));
    return added.length ? [`${where}: its plan probe ${probe.id} was recorded before ${added.join(', ')} joined the standard plan`] : [];
  });
}

export function variantNames(dir = VARIANTS_DIR): string[] {
  return existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.scratch-def.json')).map((n) => n.replace(/\.scratch-def\.json$/, '')).sort() : [];
}

export function planFieldProblems(layer: readonly PlatformFamily[], variants: readonly string[] = variantNames(), schemaFor: (name: string) => SchemaStore = (name) => openStandardSchema(CONFORMANCE_API_VERSION, name)): string[] {
  return variants.flatMap((variant) => {
    const settings = variantSettings(variant);
    const schema = schemaFor(variant);
    return plansOf(layer).flatMap(({ where, entry, plan }) =>
      objectsOf(schema, entry).flatMap(({ name, fields }) =>
        plan.differences
          .filter((d) => !d.when || settings[d.when] === true)
          .flatMap((d) => d.touches.filter((field) => !fields.has(field.toLowerCase())).map((field) => `${where}: under variant ${variant} a difference touches ${name}.${field}, which its schema lacks${d.when ? '' : ` (it needs no org setting; should it have when?)`}`)),
      ),
    );
  });
}
