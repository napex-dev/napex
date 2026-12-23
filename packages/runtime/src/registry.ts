import type {
  FutureHooks,
  NativeClassDef,
  NativeContext,
  NativeConstructor,
  NativeInstanceMethod,
  NativeMethod,
  NativeProperty,
  ApexObject,
  Plugin,
  Query,
  RenderedEmail,
  SoslSearch,
  Registry,
  Value,
  ValueTag,
} from '@napex/plugin-api';
import { isId18 } from '@napex/plugin-api';

export interface NativeClass {
  name: string;
  statics: Map<string, NativeMethod[]>;
  instance: Map<string, NativeInstanceMethod[]>;
  constructors: NativeConstructor[];
  exactConstructors?: boolean;
  typeParams: string[];
  /** Its other names, lowercase. */
  aliases: string[];
  namespace?: string;
  superclass?: string;
  extensible: boolean;
  raised?: NativeClassDef['raised'];
  namedArgument?: NativeClassDef['namedArgument'];
  writeOnlyFields?: Set<string>;
  copy?: NativeClassDef['copy'];
  /** Public instance fields, lowercase name → declared name and Apex type. */
  fields: Map<string, { name: string; type: string }>;
  /** Removed static methods, lowercase name → the last API version that had them. */
  removedStatics?: Map<string, number>;
  /** Static methods that do not exist on the platform, lowercase. */
  absentStatics?: Set<string>;
  /** Every method name Apex documents for the class, lowercase. */
  documentedMethods?: Set<string>;
  noInequality?: true;
  /** Fields Apex code may not assign, lowercase. */
  readOnlyFields: Set<string>;
  /** Read-only instance properties, lowercase name → property; present when the class lists them all. */
  getters?: Map<string, NonNullable<NativeClassDef['getters']>[string]>;
  /** Static properties, lowercase name → property. */
  properties: Map<string, NativeProperty>;
  staticLookup?: NativeClassDef['staticLookup'];
  memberLookup?: NativeClassDef['memberLookup'];
  /** An enum's constants, in order: one object each, shared by every run. */
  enumConstants?: ApexObject[];
}

/** Holds everything plugins define. Lookups are case-insensitive. */
export class NativeRegistry implements Registry {
  private readonly classes = new Map<string, NativeClass>();
  /** Maps a lowercase alias ("math", "system.math") to its class. */
  private readonly aliases = new Map<string, NativeClass>();
  readonly plugins: string[] = [];
  /** `lineage` and `typeNames` by class, worked out once the plugins have registered. */
  private readonly lineages = new Map<NativeClass, readonly NativeClass[]>();
  private readonly assignableNames = new Map<NativeClass, ReadonlySet<string>>();

  use(plugin: Plugin): this {
    if (this.plugins.includes(plugin.name)) throw new Error(`plugin already registered: ${plugin.name}`);
    plugin.register(this);
    this.plugins.push(plugin.name);
    return this;
  }

  /** The plugin that runs inline SOQL, if one was registered. */
  queryEngine: ((ctx: NativeContext, query: Query) => Value) | undefined;

  /** The plugin that runs inline SOSL, if one was registered. */
  searchEngine: ((ctx: NativeContext, search: SoslSearch) => Value) | undefined;

  defineSearchEngine(engine: (ctx: NativeContext, search: SoslSearch) => Value): void {
    if (this.searchEngine) throw new Error('a search engine is already registered');
    this.searchEngine = engine;
  }

  /** The plugin's hooks around @future calls, if one was registered. */
  futureHooks: FutureHooks | undefined;

  defineFutureHooks(hooks: FutureHooks): void {
    if (this.futureHooks) throw new Error('future hooks are already registered');
    this.futureHooks = hooks;
  }

  /** The plugin that renders stored email templates, if one was registered. */
  emailRenderer: ((ctx: NativeContext, templateId: string | null, whoId: string | null, whatId: string | null) => RenderedEmail) | undefined;

  defineEmailRenderer(renderer: (ctx: NativeContext, templateId: string | null, whoId: string | null, whatId: string | null) => RenderedEmail): void {
    if (this.emailRenderer) throw new Error('an email renderer is already registered');
    this.emailRenderer = renderer;
  }

  defineQueryEngine(engine: (ctx: NativeContext, query: Query) => Value): void {
    if (this.queryEngine) throw new Error('a query engine is already registered');
    this.queryEngine = engine;
  }

  defineClass(name: string, def: NativeClassDef): void {
    this.lineages.clear();
    this.assignableNames.clear();
    const key = name.toLowerCase();
    let cls = this.classes.get(key);
    if (!cls) {
      cls = { name, aliases: [], statics: new Map(), instance: new Map(), constructors: [], typeParams: [], extensible: false, properties: new Map(), fields: new Map(), readOnlyFields: new Set() };
      this.classes.set(key, cls);
    }
    this.aliases.set(key, cls);
    if (def.namespace) this.aliases.set(`${def.namespace}.${name}`.toLowerCase(), cls);
    for (const alias of def.aliases ?? []) {
      this.aliases.set(alias.toLowerCase(), cls);
      cls.aliases.push(alias.toLowerCase());
    }
    for (const [m, impls] of Object.entries(def.statics ?? {})) addAll(cls.statics, m, impls);
    for (const [m, impls] of Object.entries(def.instance ?? {})) addAll(cls.instance, m, impls);
    cls.constructors.push(...(def.constructors ?? []));
    if (def.exactConstructors) cls.exactConstructors = true;
    if (def.typeParams) cls.typeParams = def.typeParams;
    if (def.namespace) cls.namespace = def.namespace;
    if (def.superclass) cls.superclass = def.superclass;
    if (def.extensible) cls.extensible = true;
    if (def.raised) cls.raised = def.raised;
    if (def.copy) cls.copy = def.copy;
    if (def.removedStatics) cls.removedStatics = new Map(Object.entries(def.removedStatics).map(([m, v]) => [m.toLowerCase(), v]));
    if (def.absentStatics) cls.absentStatics = new Set([...(cls.absentStatics ?? []), ...def.absentStatics.map((m) => m.toLowerCase())]);
    if (def.documentedMethods) cls.documentedMethods = new Set([...(cls.documentedMethods ?? []), ...def.documentedMethods.map((m) => m.toLowerCase())]);
    if (def.noInequality) cls.noInequality = true;
    if (def.staticLookup) cls.staticLookup = def.staticLookup;
    if (def.memberLookup) cls.memberLookup = def.memberLookup;
    for (const [f, type] of Object.entries(def.fields ?? {})) cls.fields.set(f.toLowerCase(), { name: f, type });
    for (const f of def.readOnlyFields ?? []) cls.readOnlyFields.add(f.toLowerCase());
    if (def.getters) cls.getters = new Map(Object.entries(def.getters).map(([p, g]) => [p.toLowerCase(), g]));
    if (def.namedArgument) cls.namedArgument = def.namedArgument;
    if (def.writeOnlyFields) cls.writeOnlyFields = new Set(def.writeOnlyFields.map((f) => f.toLowerCase()));
    for (const [p, prop] of Object.entries(def.properties ?? {})) cls.properties.set(p.toLowerCase(), prop);
    if (def.enumValues) {
      const type = { name, args: [] };
      // The interpreter knows an enum constant by its native { name, ordinal }.
      cls.enumConstants = def.enumValues.map((constant, ordinal) => ({ type, fields: new Map(), native: { name: constant, ordinal } }));
    }
  }

  /** The class, then its native superclasses, nearest first. */
  lineage(cls: NativeClass | undefined): readonly NativeClass[] {
    if (!cls) return [];
    const known = this.lineages.get(cls);
    if (known) return known;
    const out: NativeClass[] = [];
    for (let c: NativeClass | undefined = cls; c; c = c.superclass ? this.findClass(c.superclass) : undefined) {
      if (out.includes(c)) throw new Error(`cyclic native superclass through ${c.name}`);
      out.push(c);
    }
    this.lineages.set(cls, out);
    return out;
  }

  /** Every name instances of the class are assignable to, lowercase, with and without namespace. */
  typeNames(cls: NativeClass | undefined): ReadonlySet<string> {
    const known = cls && this.assignableNames.get(cls);
    if (known) return known;
    const names = new Set<string>();
    if (cls) this.assignableNames.set(cls, names);
    for (const c of this.lineage(cls)) {
      names.add(c.name.toLowerCase());
      for (const alias of c.aliases) names.add(alias);
      if (c.namespace) names.add(`${c.namespace}.${c.name}`.toLowerCase());
    }
    // A List and a Set are Iterables (cases collections/032, 034).
    if (cls?.name.toLowerCase() === 'list' || cls?.name.toLowerCase() === 'set') names.add('iterable').add('system.iterable');
    return names;
  }

  /** "Nebula.Logger" for a namespace-qualified name of a namespaced native class, else undefined. */
  qualifiedName(dottedName: string): string | undefined {
    const cls = this.findClass(dottedName);
    if (!cls?.namespace) return undefined;
    const qualified = `${cls.namespace}.${cls.name}`;
    return qualified.toLowerCase() === dottedName.toLowerCase() ? qualified : undefined;
  }

  /** Whether a bare name written in code is a class's and never the object's of that name: `Location` is System.Location, the object is `Schema.Location` (case types/194). */
  hidesObject(name: string): boolean {
    const key = name.toLowerCase();
    return !key.includes('.') && this.findClass(key)?.name.toLowerCase() === `system.${key}`;
  }

  findClass(dottedName: string): NativeClass | undefined {
    return this.aliases.get(dottedName.toLowerCase());
  }
}

function addAll<T>(map: Map<string, T[]>, name: string, impls: T | T[]) {
  const key = name.toLowerCase();
  const list = map.get(key) ?? [];
  list.push(...(Array.isArray(impls) ? impls : [impls]));
  map.set(key, list);
}

/** Type names each runtime value is assignable to. Grows with the type checker. */
const ASSIGNABLE: Record<ValueTag, string[]> = {
  Integer: ['integer', 'long', 'decimal', 'double'],
  Long: ['long', 'decimal', 'double'],
  Decimal: ['decimal'],
  Double: ['double'],
  String: ['string'],
  Boolean: ['boolean'],
  Ref: [],
};

const erasures = new Map<string, string>();

/** A written type's name, lowercase and without its type arguments. */
export function erased(type: string): string {
  let p = erasures.get(type);
  if (p === undefined) erasures.set(type, (p = type.toLowerCase().replace(/<.*$/, '')));
  return p;
}

/**
 * Whether a parameter of the named type accepts the value at runtime. Generic
 * arguments are erased: `List<String>` accepts any List. The type checker
 * checks the rest.
 */
export function accepts(param: string, value: Value): boolean {
  if (value === null) return true;
  const p = erased(param);
  if (p === 'object') return true;
  if (value.t === 'Ref') return value.v.type.name.toLowerCase() === p;
  // An Id value is held as its 18-character String.
  // A deserialized Database result keeps the Id text it was given, 15 characters or an 18 with any suffix (case dml/305).
  if (value.t === 'String' && p === 'id') return isId18(value.v) || /^[0-9A-Za-z]{15}([0-9A-Za-z]{3})?$/.test(value.v);
  return ASSIGNABLE[value.t].includes(p);
}

/**
 * Picks the native overload whose parameters accept the arguments. First match
 * wins. A type variable (`T`, `K`, `V`) accepts anything.
 */
export function pickOverload<T extends { params: string[] }>(
  overloads: T[],
  args: Value[],
  acceptsValue: (param: string, v: Value) => boolean = accepts,
): T | undefined {
  // Every one-letter type name is a type variable.
  const fits = (p: string, v: Value) => p.length === 1 || acceptsValue(p, v);
  return overloads.find((o) => o.params.length === args.length && o.params.every((p, i) => fits(p, args[i]!)));
}
