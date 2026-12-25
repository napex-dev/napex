// Reads a managed package's signatures from an org through `sf`, and tells an empty answer from an empty package.

import { setTimeout } from 'node:timers/promises';
import type { ClassSignature, PackageSignatures } from '@napex/apex-classes';
import { runSf } from './sf.ts';

export interface ApexClassRow {
  SymbolTable: SymbolTable | null;
}

export interface PullIo {
  query(targetOrg: string, soql: string): Promise<ApexClassRow[]>;
  pause(ms: number): Promise<unknown>;
}

const sfIo: PullIo = { query: sfQuery, pause: (ms) => setTimeout(ms) };

const RETRY_PAUSES_MS = [2000, 5000, 10000];

export async function pullSignatures(targetOrg: string, namespace: string, io: PullIo = sfIo): Promise<PackageSignatures> {
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(namespace)) throw new Error(`not a namespace: ${namespace}`);
  const soql = `SELECT Name, SymbolTable FROM ApexClass WHERE NamespacePrefix = '${namespace}'`;
  for (let attempt = 0; ; attempt++) {
    const rows = await io.query(targetOrg, soql);
    if (!rows.length) {
      throw new Error(`namespace ${namespace} has no Apex classes in ${targetOrg}: the package is not installed there, or it has no Apex`);
    }
    const tables = rows.flatMap((r) => (r.SymbolTable ? [r.SymbolTable] : []));
    if (tables.length) {
      const sigs = fromSymbolTables(namespace, tables);
      if (!sigs.classes.length) throw new Error(`namespace ${namespace} has Apex classes in ${targetOrg}, but no symbol table is of a global class: there are no signatures to write`);
      return sigs;
    }
    const pause = RETRY_PAUSES_MS[attempt];
    if (pause === undefined) {
      throw new Error(
        `${targetOrg} returned the Apex classes of ${namespace} without their symbol tables, ${attempt + 1} times. ` +
          `This happens when another package add runs against the same org, so run this one again alone. ` +
          `A package with no global classes can look the same.`,
      );
    }
    await io.pause(pause);
  }
}

async function sfQuery(targetOrg: string, soql: string): Promise<ApexClassRow[]> {
  const args = ['data', 'query', '--use-tooling-api', '--target-org', targetOrg, '--query', soql, '--json'];
  let out: string;
  try {
    out = (await runSf(args)).stdout;
  } catch (err) {
    const e = err as { stdout?: string; message: string };
    if (!e.stdout?.trim().startsWith('{')) throw new Error(`sf data query failed in ${targetOrg}: ${e.message.split('\n')[0]}`);
    out = e.stdout;
  }
  const parsed = JSON.parse(out) as { status?: number; message?: string; result?: { records: ApexClassRow[] } };
  if (parsed.status !== 0 || !parsed.result) throw new Error(parsed.message ?? `query failed in ${targetOrg}`);
  return parsed.result.records;
}

export interface SymbolTable {
  name: string;
  parentClass?: string | null;
  interfaces?: string[];
  tableDeclaration?: { modifiers?: string[] };
  constructors?: SymbolMember[];
  methods?: (SymbolMember & { returnType?: string | null })[];
  properties?: SymbolMember[];
  innerClasses?: SymbolTable[];
}

interface SymbolMember {
  name: string;
  modifiers?: string[];
  type?: string | null;
  parameters?: { name: string; type: string }[];
}

const isGlobal = (m: { modifiers?: string[] }) => m.modifiers?.some((x) => x.toLowerCase() === 'global') ?? false;
const isStatic = (m: { modifiers?: string[] }) => m.modifiers?.some((x) => x.toLowerCase() === 'static') ?? false;

export function fromSymbolTables(namespace: string, tables: SymbolTable[]): PackageSignatures {
  const globals = tables.filter((t) => isGlobal(t.tableDeclaration ?? {}));
  const known = new Set<string>();
  const collect = (t: SymbolTable, prefix: string) => {
    const name = `${prefix}${simpleName(namespace, t.name)}`;
    known.add(name.toLowerCase());
    for (const i of t.innerClasses ?? []) collect(i, `${name}.`);
  };
  for (const t of globals) collect(t, '');

  const convert = (t: SymbolTable, path: string[]): ClassSignature => {
    const name = simpleName(namespace, t.name);
    const here = [...path, name];
    const q = (type: string) => qualify(namespace, known, here, type);
    const params = (m: SymbolMember) => (m.parameters ?? []).map((p) => ({ name: p.name, type: q(p.type) }));
    const sig: ClassSignature = {
      name,
      constructors: (t.constructors ?? []).filter(isGlobal).map((c) => ({ params: params(c) })),
      methods: (t.methods ?? []).filter(isGlobal).map((m) => ({ name: m.name, static: isStatic(m), params: params(m), returns: q(m.returnType ?? 'void') })),
      properties: (t.properties ?? []).filter(isGlobal).map((p) => ({ name: p.name, type: q(p.type ?? 'Object'), static: isStatic(p) })),
      inner: (t.innerClasses ?? []).filter((i) => isGlobal(i.tableDeclaration ?? {})).map((i) => convert(i, here)),
    };
    if (t.parentClass) sig.superclass = q(t.parentClass);
    if (t.interfaces?.length) sig.interfaces = t.interfaces.map(q);
    return sig;
  };
  const classes = globals.map((t) => convert(t, [])).sort((a, b) => a.name.localeCompare(b.name));
  return { namespace, classes };
}

function simpleName(namespace: string, name: string): string {
  const prefix = `${namespace}.`;
  return name.toLowerCase().startsWith(prefix.toLowerCase()) ? name.slice(prefix.length) : name;
}

function qualify(namespace: string, known: Set<string>, path: string[], type: string): string {
  return type.replace(/[A-Za-z_][\w.]*/g, (name) => {
    if (name.toLowerCase().startsWith(`${namespace.toLowerCase()}.`)) return name;
    for (let i = path.length; i >= 0; i--) {
      const candidate = [...path.slice(0, i), name].join('.');
      if (known.has(candidate.toLowerCase())) return `${namespace}.${candidate}`;
    }
    return name;
  });
}
