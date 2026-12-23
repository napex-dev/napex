// The class model shared by the type checker and the interpreter: user classes
// built from declarations, and how a type name resolves from a piece of code.

import type * as A from '@napex/parser';
import { loadedClass, namespaceOf } from './namespaced.ts';

/** A user-defined (Apex source) class, interface or enum. */
export interface UserClass {
  decl: A.ClassDecl;
  /** Qualified name as Apex prints it: "Point", "Outer.Inner". */
  name: string;
  outer?: UserClass;
  methods: Map<string, A.MethodDecl[]>;
  fields: Map<string, A.FieldDecl>;
  properties: Map<string, A.PropertyDecl>;
  inner: Map<string, UserClass>;
  /**
   * The package stub this class is a fake for: set when the class is Apex
   * under a managed package's namespace with the stub's qualified name
   * (docs/explanation/design/project.md). The class then extends the stub implicitly, so methods
   * it does not declare fall back to the stub's.
   */
  stub?: A.TypeRef;
  /** The `apiVersion` of the class's `-meta.xml` (or the project's `sourceApiVersion`); undefined when unknown, then the current version applies. Inner classes carry their outer class's. */
  apiVersion?: number;
  /** The namespace of the package this class is installed from; set on the outer class only. Its code sees the package's own classes before the project's and other packages' of the same name. */
  namespace?: string;
}

export function buildClass(decl: A.ClassDecl, outer?: UserClass, apiVersion: number | null | undefined = outer?.apiVersion, namespace?: string | null): UserClass {
  const cls: UserClass = {
    ...(apiVersion != null && { apiVersion }),
    ...(namespace && { namespace }),
    decl,
    name: outer ? `${outer.name}.${decl.name}` : decl.name,
    outer,
    methods: groupMethods(decl.methods),
    fields: new Map(decl.fields.map((f) => [f.name.toLowerCase(), f])),
    properties: new Map(decl.properties.map((p) => [p.name.toLowerCase(), p])),
    inner: new Map(),
  };
  for (const d of decl.classes) cls.inner.set(d.name.toLowerCase(), buildClass(d, cls, apiVersion));
  return cls;
}

/** Every class, inner classes included, keyed by lowercase qualified name. */
export function allClasses(cls: UserClass): [string, UserClass][] {
  return [[cls.name.toLowerCase(), cls], ...[...cls.inner.values()].flatMap(allClasses)];
}

/**
 * Links fakes to package stubs: every class keyed under a namespace
 * ("nebula.logger") that has no `extends` and whose key names a native class
 * becomes a fake for it. `nativeName` gives a native class's qualified name as
 * Apex prints it ("Nebula.Logger"), or undefined. Returns the classes linked.
 */
export function linkStubs(classes: Map<string, UserClass>, nativeName: (qualifiedName: string) => string | undefined): UserClass[] {
  const linked: UserClass[] = [];
  for (const [key, cls] of classes) {
    if (!key.includes('.') || key === cls.name.toLowerCase() || cls.decl.extends || cls.stub) continue;
    const name = nativeName(key);
    if (!name) continue;
    cls.stub = { name, args: [], loc: cls.decl.loc };
    linked.push(cls);
  }
  return linked;
}

export function groupMethods(methods: A.MethodDecl[]): Map<string, A.MethodDecl[]> {
  const map = new Map<string, A.MethodDecl[]>();
  for (const m of methods) {
    const key = m.name.toLowerCase();
    map.set(key, [...(map.get(key) ?? []), m]);
  }
  return map;
}

export function isStatic(m: { modifiers: string[] }): boolean {
  return m.modifiers.includes('static');
}

/**
 * Type-name resolution over the user classes of one run: classes declared in
 * an anonymous script shadow loaded ones. Lookups never throw; a name that
 * resolves to nothing is undefined.
 */
export class ClassTable {
  readonly loaded: Map<string, UserClass>;
  readonly script: Map<string, UserClass>;

  constructor(loaded: Map<string, UserClass>, script: Map<string, UserClass> = new Map()) {
    this.loaded = loaded;
    this.script = script;
  }

  /**
   * A type name as seen from code in `from`: enclosing classes and their inner
   * types (inherited ones included), then script, then loaded classes.
   */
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
      // A package's own class of the name and the plain name both decide what the name means from here.
      const ns = namespaceOf(from);
      if (ns) this.resolved.set(`${ns}.${key}`, this.loaded.get(`${ns}.${key}`)?.decl);
      this.resolved.set(key, this.loaded.get(key)?.decl);
    }
    return found;
  }

  /** When set, every name resolved among the script and loaded classes is noted here with the declaration found (checker/cache.ts). */
  resolved: Map<string, A.ClassDecl | undefined> | undefined;

  /** The user superclass; undefined when there is none or it is not a user class. */
  superOf(cls: UserClass): UserClass | undefined {
    const ext = cls.decl.extends;
    if (!ext) return undefined;
    const found = this.lookup(ext.name, cls.outer);
    return found === cls ? undefined : found;
  }

  /** The class itself, then its user superclasses, nearest first. Stops at a cycle. */
  lineage(cls: UserClass): UserClass[] {
    const out: UserClass[] = [];
    for (let c: UserClass | undefined = cls; c && !out.includes(c); c = this.superOf(c)) out.push(c);
    return out;
  }

  /** The `extends` type at the top of the lineage that is not a user class (a native or unknown superclass), if any. */
  foreignBase(cls: UserClass): A.TypeRef | undefined {
    const top = this.lineage(cls).at(-1)!;
    if (top.decl.extends) return this.superOf(top) ? undefined : top.decl.extends;
    return top.stub;
  }

  /** The user interfaces a class or interface implements or extends, transitively, superclasses' included. */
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

  /** Whether every interface a class names resolves to a user interface. */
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

  /** Whether instances of `a` are instances of `b`: same class, a superclass, or an interface. */
  isSubtype(a: UserClass, b: UserClass): boolean {
    return this.lineage(a).includes(b) || this.interfaces(a).includes(b);
  }
}
