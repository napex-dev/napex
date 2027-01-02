import { type StatementHooks, type NativeClassDef, type NativeContext, type NativeConstructor, type NativeInstanceMethod, type NativeMethod, type NativeProperty, type ApexObject, type NativeClasses, type Query, type RenderedEmail, type SoslSearch, type Registry, type Value, type ValueTag, type NativeSignature, asId, isId18, type QueryLoop } from '@napex/apex-model';
import { guarded } from './native-bug.ts';

function answeringId<F>(impl: F): F {
  const native = impl as (a: unknown, b: unknown, c: unknown) => Value;
  return ((a: unknown, b: unknown, c: unknown) => asId(native(a, b, c))) as F;
}

export interface NativeClass {
  readonly name: string;
  readonly statics: ReadonlyMap<string, NativeMethod[]>;
  readonly instance: ReadonlyMap<string, NativeInstanceMethod[]>;
  readonly constructors: readonly NativeConstructor[];
  readonly exactConstructors?: boolean;
  readonly hiddenConstructors?: NativeClassDef['hiddenConstructors'];
  readonly notConstructible?: true;
  readonly abstractClass?: true;
  readonly takesNullLiteral?: true;
  readonly typeParams: readonly string[];
  readonly aliases: readonly string[];
  readonly namespace?: string;
  readonly superclass?: string;
  readonly interfaces?: readonly string[];
  readonly json?: NativeClassDef['json'];
  readonly extensible: boolean;
  readonly raised?: NativeClassDef['raised'];
  readonly namedArgument?: NativeClassDef['namedArgument'];
  readonly writeOnlyFields?: ReadonlySet<string>;
  readonly unreadableFields?: ReadonlySet<string>;
  readonly copy?: NativeClassDef['copy'];
  readonly heapSize?: NativeClassDef['heapSize'];
  readonly notSerializable?: NativeClassDef['notSerializable'];
  readonly fields: ReadonlyMap<string, { name: string; type: string }>;
  readonly removedStatics?: ReadonlyMap<string, number>;
  readonly absentStatics?: ReadonlySet<string>;
  readonly documentedMethods?: ReadonlySet<string>;
  readonly declaredNames?: ReadonlyMap<string, string>;
  readonly noInequality?: true;
  readonly noClone?: true;
  readonly readOnlyFields: ReadonlySet<string>;
  readonly getters?: ReadonlyMap<string, NonNullable<NativeClassDef['getters']>[string]>;
  readonly properties: ReadonlyMap<string, NativeProperty>;
  readonly staticLookup?: NativeClassDef['staticLookup'];
  readonly memberLookup?: NativeClassDef['memberLookup'];
  readonly written?: NativeClassDef['written'];
  readonly enumConstants?: readonly ApexObject[];
  readonly nullNamesNoConstant?: true;
}

type Registering = { -readonly [K in keyof NativeClass]: NativeClass[K] } & {
  statics: Map<string, NativeMethod[]>;
  instance: Map<string, NativeInstanceMethod[]>;
  constructors: NativeConstructor[];
  aliases: string[];
  fields: Map<string, { name: string; type: string }>;
  readOnlyFields: Set<string>;
  properties: Map<string, NativeProperty>;
};

export class NativeRegistry implements Registry {
  private readonly classes = new Map<string, Registering>();
  private readonly aliases = new Map<string, NativeClass>();
  readonly registered: string[] = [];
  private readonly lineages = new Map<NativeClass, readonly NativeClass[]>();
  private readonly writtenWithNamespace = new Set<string>();
  private readonly assignableNames = new Map<NativeClass, ReadonlySet<string>>();

  use(classes: NativeClasses): this {
    if (this.registered.includes(classes.name)) throw new Error(`native classes already registered: ${classes.name}`);
    classes.register(this);
    this.registered.push(classes.name);
    return this;
  }

  queryEngine: ((ctx: NativeContext, query: Query) => Value) | undefined;

  queryLoop: QueryLoop | undefined;

  defineQueryLoop(loop: QueryLoop): void {
    if (this.queryLoop) throw new Error('a query loop is already registered');
    this.queryLoop = loop;
  }

  searchEngine: ((ctx: NativeContext, search: SoslSearch) => Value) | undefined;

  defineSearchEngine(engine: (ctx: NativeContext, search: SoslSearch) => Value): void {
    if (this.searchEngine) throw new Error('a search engine is already registered');
    this.searchEngine = engine;
  }

  statementHooks: StatementHooks | undefined;

  defineStatementHooks(hooks: StatementHooks): void {
    if (this.statementHooks) throw new Error('statement hooks are already registered');
    this.statementHooks = hooks;
  }

  heapLimit: ((ctx: NativeContext) => number) | undefined;

  defineHeapLimit(limit: (ctx: NativeContext) => number): void {
    if (this.heapLimit) throw new Error('a heap limit is already registered');
    this.heapLimit = limit;
  }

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
    const guard = <T extends { impl: (a: never, b: never, c: never) => unknown }>(member: string, impls: T | T[]): T[] =>
      (Array.isArray(impls) ? impls : [impls]).map((o) => ({ ...o, impl: guarded(`${name}.${member}`, (o as Partial<NativeSignature>).returns === 'Id' && !(o as Partial<NativeSignature>).answersString ? answeringId(o.impl) : o.impl) }));
    for (const [m, impls] of Object.entries(def.statics ?? {})) addAll(cls.statics, m, guard(m, impls));
    for (const [m, impls] of Object.entries(def.instance ?? {})) addAll(cls.instance, m, guard(m, impls));
    cls.constructors.push(...guard('<init>', [...(def.constructors ?? [])]));
    if (def.exactConstructors) cls.exactConstructors = true;
    if (def.hiddenConstructors) cls.hiddenConstructors = def.hiddenConstructors;
    if (def.notConstructible) cls.notConstructible = true;
    if (def.abstractClass) cls.abstractClass = true;
    if (def.takesNullLiteral) cls.takesNullLiteral = true;
    if (def.typeParams) cls.typeParams = def.typeParams;
    if (def.namespace) cls.namespace = def.namespace;
    if (def.superclass) cls.superclass = def.superclass;
    if (def.interfaces) cls.interfaces = def.interfaces;
    if (def.json) cls.json = def.json;
    if (def.extensible) cls.extensible = true;
    if (def.raised) cls.raised = def.raised;
    if (def.copy) cls.copy = def.copy;
    if (def.heapSize) cls.heapSize = def.heapSize;
    if (def.notSerializable) cls.notSerializable = def.notSerializable;
    if (def.namespaceRequired) this.writtenWithNamespace.add((def.namespace ? name : name.slice(name.indexOf('.') + 1)).toLowerCase());
    const declared = [...Object.keys(def.statics ?? {}), ...Object.keys(def.instance ?? {})];
    cls.declaredNames = new Map([...(cls.declaredNames ?? []), ...declared.map((m) => [m.toLowerCase(), m] as const)]);
    if (def.removedStatics) cls.removedStatics = new Map(Object.entries(def.removedStatics).map(([m, v]) => [m.toLowerCase(), v]));
    if (def.absentStatics) cls.absentStatics = new Set([...(cls.absentStatics ?? []), ...def.absentStatics.map((m) => m.toLowerCase())]);
    if (def.documentedMethods) cls.documentedMethods = new Set([...(cls.documentedMethods ?? []), ...def.documentedMethods.map((m) => m.toLowerCase())]);
    if (def.noInequality) cls.noInequality = true;
    if (def.noClone) cls.noClone = true;
    if (def.staticLookup) cls.staticLookup = def.staticLookup;
    if (def.memberLookup) cls.memberLookup = def.memberLookup;
    if (def.written) cls.written = def.written;
    for (const [f, type] of Object.entries(def.fields ?? {})) cls.fields.set(f.toLowerCase(), { name: f, type });
    for (const f of def.readOnlyFields ?? []) cls.readOnlyFields.add(f.toLowerCase());
    if (def.getters) cls.getters = new Map(Object.entries(def.getters).map(([p, g]) => [p.toLowerCase(), { type: g.type, get: guarded(`${name}.${p}`, g.type === 'Id' ? answeringId(g.get) : g.get) }]));
    if (def.namedArgument) cls.namedArgument = def.namedArgument;
    if (def.writeOnlyFields) cls.writeOnlyFields = new Set(def.writeOnlyFields.map((f) => f.toLowerCase()));
    if (def.unreadableFields) cls.unreadableFields = new Set(def.unreadableFields.map((f) => f.toLowerCase()));
    for (const [p, { type, final, get, set }] of Object.entries(def.properties ?? {})) {
      cls.properties.set(p.toLowerCase(), { type, ...(final && { final }), get: guarded(`${name}.${p}`, get), ...(set && { set: guarded(`${name}.${p}`, set) }) });
    }
    if (def.nullNamesNoConstant) cls.nullNamesNoConstant = true;
    if (def.enumValues) {
      const type = { name, args: [] };
      cls.enumConstants = def.enumValues.map((constant, ordinal) => ({ type, fields: new Map(), native: { name: constant, ordinal } }));
    }
  }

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

  typeNames(cls: NativeClass | undefined): ReadonlySet<string> {
    const known = cls && this.assignableNames.get(cls);
    if (known) return known;
    const names = new Set<string>();
    if (cls) this.assignableNames.set(cls, names);
    for (const c of this.lineage(cls)) {
      names.add(c.name.toLowerCase());
      for (const alias of c.aliases) names.add(alias);
      if (c.namespace) names.add(`${c.namespace}.${c.name}`.toLowerCase());
      for (const i of c.interfaces ?? []) for (const name of this.typeNames(this.findClass(i))) names.add(name);
    }
    if (cls?.name.toLowerCase() === 'list' || cls?.name.toLowerCase() === 'set') names.add('iterable').add('system.iterable');
    return names;
  }

  qualifiedName(dottedName: string): string | undefined {
    const cls = this.findClass(dottedName);
    if (!cls?.namespace) return undefined;
    const qualified = `${cls.namespace}.${cls.name}`;
    return qualified.toLowerCase() === dottedName.toLowerCase() ? qualified : undefined;
  }

  hidesObject(name: string): boolean {
    const key = name.toLowerCase();
    return !key.includes('.') && this.findClass(key)?.name.toLowerCase() === `system.${key}`;
  }

  isNamespace(name: string): boolean {
    const prefix = `${name.toLowerCase()}.`;
    return [...this.aliases.keys()].some((key) => key.startsWith(prefix));
  }

  namespaceRequired(written: string): boolean {
    return this.writtenWithNamespace.has(written.toLowerCase().replace(/^system\./, ''));
  }

  findClass(dottedName: string): NativeClass | undefined {
    return this.aliases.get(dottedName.toLowerCase());
  }
}

function addAll<T>(map: Map<string, T[]>, name: string, impls: T[]) {
  const key = name.toLowerCase();
  const list = map.get(key) ?? [];
  list.push(...impls);
  map.set(key, list);
}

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

export function erased(type: string): string {
  let p = erasures.get(type);
  if (p === undefined) erasures.set(type, (p = type.toLowerCase().replace(/<.*$/, '')));
  return p;
}

export function accepts(param: string, value: Value): boolean {
  if (value === null) return true;
  const p = erased(param);
  if (p === 'object') return true;
  if (value.t === 'Ref') return value.v.type.name.toLowerCase() === p;
  if (value.t === 'String' && p === 'id') return isId18(value.v) || /^[0-9A-Za-z]{15}([0-9A-Za-z]{3})?$/.test(value.v);
  return ASSIGNABLE[value.t].includes(p);
}

export function pickOverload<T extends { readonly params: readonly string[] }>(
  overloads: readonly T[],
  args: readonly Value[],
  acceptsValue: (param: string, v: Value) => boolean = accepts,
): T | undefined {
  const fits = (p: string, v: Value) => p.length === 1 || acceptsValue(p, v);
  return overloads.find((o) => o.params.length === args.length && o.params.every((p, i) => fits(p, args[i]!)));
}
