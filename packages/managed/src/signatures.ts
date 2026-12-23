// A managed package's global API, as subscriber code sees it: class, method,
// constructor and property signatures, no bodies. Stored as JSON per package
// (`napex package pull`) and turned into a package stub (stubs.ts).

/** One package's signatures. The file format of `<Namespace>.signatures.json`. */
export interface PackageSignatures {
  namespace: string;
  classes: ClassSignature[];
}

export interface ClassSignature {
  /** Simple name, as declared: "Logger", "SaveMethod". */
  name: string;
  /** Qualified superclass, e.g. "Exception" or "Nebula.LogMessage". */
  superclass?: string;
  interfaces?: string[];
  constructors: { params: Param[] }[];
  methods: MethodSignature[];
  properties: PropertySignature[];
  inner: ClassSignature[];
}

export interface Param {
  name: string;
  /**
   * Apex type name; same-package types are namespace-qualified. Generic
   * arguments may be missing: the org's SymbolTable reports `List<SObject>`
   * as `List`.
   */
  type: string;
}

export interface MethodSignature {
  name: string;
  static: boolean;
  params: Param[];
  returns: string;
}

export interface PropertySignature {
  name: string;
  type: string;
  static: boolean;
}

// ---------- From the org's SymbolTable ----------

/** The parts of a Tooling API ApexClass.SymbolTable this module reads. */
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

/**
 * Signatures from the SymbolTables of a namespace's classes. Keeps only global
 * classes and members: what a subscriber org can call. Same-package type names
 * are qualified with the namespace, so they resolve to the package's classes
 * and not to an org class of the same name.
 */
export function fromSymbolTables(namespace: string, tables: SymbolTable[]): PackageSignatures {
  const globals = tables.filter((t) => isGlobal(t.tableDeclaration ?? {}));
  // Qualified class names in the package, lowercase, without the namespace: "logger", "logger.savemethod".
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

/** "Nebula.Logger" → "Logger"; inner classes are already simple. */
function simpleName(namespace: string, name: string): string {
  const prefix = `${namespace}.`;
  return name.toLowerCase().startsWith(prefix.toLowerCase()) ? name.slice(prefix.length) : name;
}

/**
 * Qualifies every same-package class name in a type with the namespace, as
 * seen from the class at `path`: its own inner classes, its enclosing classes'
 * inner classes, then top-level package classes.
 */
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
