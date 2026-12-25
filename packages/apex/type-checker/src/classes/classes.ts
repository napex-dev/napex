// The class model the type checker and the interpreter share: user classes built from declarations, and how a type name resolves from code.
import type * as A from '@napex/apex-parser';

export interface UserClass {
  readonly decl: A.ClassDecl;
  readonly name: string;
  readonly outer?: UserClass;
  readonly methods: ReadonlyMap<string, readonly A.MethodDecl[]>;
  readonly fields: ReadonlyMap<string, A.FieldDecl>;
  readonly properties: ReadonlyMap<string, A.PropertyDecl>;
  readonly inner: ReadonlyMap<string, UserClass>;
  readonly stub?: A.TypeRef;
  readonly apiVersion?: number;
  readonly namespace?: string;
}

export type NativeName = (qualifiedName: string) => string | undefined;

export function buildClass(decl: A.ClassDecl, outer?: UserClass, apiVersion: number | null | undefined = outer?.apiVersion, namespace?: string | null, nativeName?: NativeName): UserClass {
  const name = outer ? `${outer.name}.${decl.name}` : decl.name;
  const spaced = namespace ?? namespaceOf(outer);
  const native = spaced && !decl.extends ? nativeName?.(`${spaced}.${name}`.toLowerCase()) : undefined;
  const inner = new Map<string, UserClass>();
  const cls: UserClass = {
    ...(apiVersion != null && { apiVersion }),
    ...(namespace && { namespace }),
    ...(native && { stub: { name: native, args: [], loc: decl.loc } }),
    decl,
    name,
    outer,
    methods: groupMethods(decl.methods),
    fields: new Map(decl.fields.map((f) => [f.name.toLowerCase(), f])),
    properties: new Map(decl.properties.map((p) => [p.name.toLowerCase(), p])),
    inner,
  };
  for (const d of decl.classes) inner.set(d.name.toLowerCase(), buildClass(d, cls, apiVersion, undefined, nativeName));
  return cls;
}

export function allClasses(cls: UserClass): [string, UserClass][] {
  return [[cls.name.toLowerCase(), cls], ...[...cls.inner.values()].flatMap(allClasses)];
}

export function groupMethods(methods: A.MethodDecl[]): Map<string, A.MethodDecl[]> {
  const map = new Map<string, A.MethodDecl[]>();
  for (const m of methods) {
    const key = m.name.toLowerCase();
    map.set(key, [...(map.get(key) ?? []), m]);
  }
  return map;
}

export function namespaceOf(from: UserClass | undefined): string | undefined {
  let c = from;
  while (c?.outer) c = c.outer;
  return c?.namespace;
}

function loadedClass<T>(loaded: ReadonlyMap<string, T>, key: string, from: UserClass | undefined): T | undefined {
  const ns = namespaceOf(from);
  return (ns ? loaded.get(`${ns}.${key}`.toLowerCase()) : undefined) ?? loaded.get(key);
}

export function isStatic(m: { modifiers: string[] }): boolean {
  return m.modifiers.includes('static');
}

export class ClassTable {
  readonly loaded: Map<string, UserClass>;
  readonly script: Map<string, UserClass>;

  constructor(loaded: Map<string, UserClass>, script: Map<string, UserClass> = new Map()) {
    this.loaded = loaded;
    this.script = script;
  }

  lookup(name: string, from: UserClass | undefined): UserClass | undefined {
    const key = name.toLowerCase();
    for (let c = from; c; c = c.outer) {
      if (c.name.toLowerCase() === key || c.decl.name.toLowerCase() === key) return c;
      for (const s of this.lineage(c)) {
        const inner = s.inner.get(key);
        if (inner) return inner;
      }
    }
    const found = this.script.get(key) ?? loadedClass(this.loaded, key, from);
    if (this.resolved) {
      const ns = namespaceOf(from);
      if (ns) this.resolved.set(`${ns}.${key}`, this.loaded.get(`${ns}.${key}`)?.decl);
      this.resolved.set(key, this.loaded.get(key)?.decl);
    }
    return found;
  }

  resolved: Map<string, A.ClassDecl | undefined> | undefined;

  superOf(cls: UserClass): UserClass | undefined {
    const ext = cls.decl.extends;
    if (!ext) return undefined;
    const found = this.lookup(ext.name, cls.outer);
    return found === cls ? undefined : found;
  }

  lineage(cls: UserClass): UserClass[] {
    const out: UserClass[] = [];
    for (let c: UserClass | undefined = cls; c && !out.includes(c); c = this.superOf(c)) out.push(c);
    return out;
  }

  foreignBase(cls: UserClass): A.TypeRef | undefined {
    const top = this.lineage(cls).at(-1)!;
    if (top.decl.extends) return this.superOf(top) ? undefined : top.decl.extends;
    return top.stub;
  }

  interfaces(cls: UserClass): UserClass[] {
    const out: UserClass[] = [];
    const visit = (c: UserClass) => {
      for (const i of c.decl.implements) {
        const iface = this.lookup(i.name, c.outer ?? c);
        if (iface && !out.includes(iface)) {
          out.push(iface);
          visit(iface);
        }
      }
    };
    for (const c of this.lineage(cls)) visit(c);
    return out;
  }

  interfacesKnown(cls: UserClass): boolean {
    const seen = new Set<UserClass>();
    const visit = (c: UserClass): boolean => {
      if (seen.has(c)) return true;
      seen.add(c);
      return c.decl.implements.every((i) => {
        const iface = this.lookup(i.name, c.outer ?? c);
        return !!iface && visit(iface);
      });
    };
    return this.lineage(cls).every(visit);
  }

  isSubtype(a: UserClass, b: UserClass): boolean {
    return this.lineage(a).includes(b) || this.interfaces(a).includes(b);
  }
}
