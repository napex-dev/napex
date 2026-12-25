// Checker: the compile errors an org would report and a static type for every expression; it reports only what it is sure of.
import type * as A from '@napex/apex-parser';
import type { OrgSchema } from '@napex/apex-model';
import { ClassTable, allClasses, buildClass, groupMethods, type UserClass } from './classes/classes.ts';
import {
  NULL,
  PRIMITIVES,
  UNKNOWN,
  VOID,
  isNamed,
  isPrimitive,
  refusedScalars,
  named,
  areNamesakes,
  sobjectType,
  numericRank,
  sameStatic,
  type StaticType,
} from './types/static-type.ts';
import { checkClass, checkMethod } from './classes/declarations.ts';
import { checkLoadedClass, type CheckCache } from './walk/cache.ts';
import { assignExpr, block, condition } from './walk/statements.ts';
import { missingName, targetOf, binary, instanceOf, newExpr } from './walk/expressions.ts';
import { call } from './walk/calls.ts';
import { constructorChain } from './types/user-overloads.ts';
import type { NativeUse } from './references/missing-members.ts';
import { soql, sobjectDescribe } from './database/soql.ts';
import { isInvalidType, refuseSystemName, classType, nativeNamed, genericInterfaceMismatch, qualifiedNative } from './types/typing.ts';
export interface NativeSig {
  readonly params: readonly string[];
  returns: string;
}

export interface NativeTypeInfo {
  name: string;
  superclass?: string;
  readonly statics: ReadonlyMap<string, NativeSig[]>;
  readonly instance: ReadonlyMap<string, NativeSig[]>;
  typeParams: readonly string[];
  removedStatics?: ReadonlyMap<string, number>;
  absentStatics?: ReadonlySet<string>;
  documentedMethods?: ReadonlySet<string>;
  noInequality?: true;
  constructors?: readonly { readonly params: readonly string[] }[];
  exactConstructors?: boolean;
  namespace?: string;
  readOnlyFields?: ReadonlySet<string>;
  enumConstants?: readonly { native?: unknown }[];
  getters?: ReadonlyMap<string, { type: string }>;
  fields?: ReadonlyMap<string, unknown>;
  properties?: ReadonlyMap<string, unknown>;
  staticLookup?: unknown;
  memberLookup?: unknown;
}

export interface NativeTypes {
  findClass(name: string): NativeTypeInfo | undefined;
  lineage(cls: NativeTypeInfo | undefined): readonly NativeTypeInfo[];
  typeNames(cls: NativeTypeInfo | undefined): ReadonlySet<string>;
}

export interface CompileProblem {
  message: string;
  loc: A.Loc;
}

export type StaticTypes = WeakMap<A.Expr, StaticType>;

export type Choices = WeakMap<A.Expr, A.MethodDecl | A.ConstructorDecl>;

export interface MissingField {
  object: string;
  field: string;
  written?: string;
  loc: A.Loc;
}

export interface CheckResult {
  problems: CompileProblem[];
  missingFields: MissingField[];
  nativeUse: NativeUse;
  types: StaticTypes;
  choices: Choices;
}

export interface Candidate {
  m: A.MethodDecl;
  owner: UserClass | undefined;
}

export class Scope {
  private readonly vars = new Map<string, StaticType>();
  readonly parent: Scope | null;
  readonly topLevel: boolean;

  constructor(parent: Scope | null, topLevel = false) {
    this.parent = parent;
    this.topLevel = topLevel;
  }

  has(name: string): boolean {
    return this.vars.has(name.toLowerCase());
  }

  declare(name: string, t: StaticType) {
    this.vars.set(name.toLowerCase(), t);
  }

  lookup(name: string): StaticType | undefined {
    return this.vars.get(name.toLowerCase()) ?? this.parent?.lookup(name);
  }
}

export interface Ctx {
  owner?: UserClass;
  instance: boolean;
  scope: Scope;
  scriptBody: boolean;
}

export type Target = { type: StaticType } | { cls: UserClass } | { native: NativeTypeInfo } | { foreign: true };

export class Checker {
  problems: CompileProblem[] = [];
  missingFields: MissingField[] = [];
  nativeUse: NativeUse = { uses: 0, unresolved: 0, missing: [] };
  table: ClassTable;
  scriptMethods = new Map<string, A.MethodDecl[]>();
  topLevelNames = new Set<string>();
  invalid = new WeakSet<A.TypeRef>();
  readonly types: StaticTypes;
  readonly choices: Choices;
  readonly cache: CheckCache | undefined;
  readonly orgTypes: OrgSchema | undefined;
  asUser = false;
  get hidesFields(): boolean {
    return this.asUser && !!this.orgTypes?.hidesFields;
  }

  readonly labels?: ReadonlyMap<string, string>;

  readonly flows?: ReadonlySet<string>;

  readonly natives: NativeTypes;

  constructor(
    loaded: Map<string, UserClass>,
    natives: NativeTypes,
    options: { types?: StaticTypes; choices?: Choices; orgTypes?: OrgSchema; labels?: ReadonlyMap<string, string>; flows?: ReadonlySet<string>; cache?: CheckCache } = {},
  ) {
    this.flows = options.flows;
    this.natives = natives;
    this.table = new ClassTable(loaded);
    this.cache = options.cache;
    this.types = options.types ?? options.cache?.types ?? new WeakMap();
    this.choices = options.choices ?? options.cache?.choices ?? new WeakMap();
    this.orgTypes = options.orgTypes;
    this.labels = options.labels;
  }

  checkLoaded(only: Iterable<UserClass> = this.table.loaded.values()): CheckResult {
    this.asUser = false;
    for (const cls of new Set(only)) if (!cls.outer) checkLoadedClass(this, cls);
    return this.result();
  }

  checkAnonymous(unit: A.AnonymousUnit): CheckResult {
    return this.checkUnit(unit, true);
  }

  checkTrigger(decl: A.TriggerDecl): CheckResult {
    return this.checkUnit(decl.unit, false);
  }

  checkUnit(unit: A.AnonymousUnit, asUser: boolean): CheckResult {
    const script = new Map(unit.classes.flatMap((d) => allClasses(buildClass(d))));
    this.table = new ClassTable(this.table.loaded, script);
    this.asUser = asUser;
    this.scriptMethods = groupMethods(unit.methods);
    for (const s of unit.body.stmts) if (s.kind === 'LocalVar') for (const d of s.decls) this.topLevelNames.add(d.name.toLowerCase());
    for (const cls of script.values()) if (!cls.outer) checkClass(this, cls, false, true);
    for (const m of unit.methods) checkMethod(this, m, undefined);
    block(this, unit.body, { instance: false, scope: new Scope(null, true), scriptBody: true }, true);
    return this.result();
  }

  result(): CheckResult {
    const problems = this.problems.splice(0).sort((a, b) => a.loc.line - b.loc.line || a.loc.col - b.loc.col);
    const nativeUse = this.nativeUse;
    this.nativeUse = { uses: 0, unresolved: 0, missing: [] };
    return { problems, missingFields: this.missingFields.splice(0), nativeUse, types: this.types, choices: this.choices };
  }

  report(message: string, loc: A.Loc) {
    this.problems.push({ message, loc });
  }

  expr(e: A.Expr, ctx: Ctx): StaticType {
    const t = this.exprInner(e, ctx);
    this.types.set(e, t);
    return t;
  }

  exprInner(e: A.Expr, ctx: Ctx): StaticType {
    switch (e.kind) {
      case 'Literal':
        return e.type === 'Null' ? NULL : named(e.type);
      case 'Soql':
        soql(this, e, e.query, ctx);
        return UNKNOWN;
      case 'Sosl':
        if (e.find) this.expr(e.find, ctx);
        return UNKNOWN;
      case 'Name':
      case 'Dot': {
        const target = targetOf(this, e, ctx);
        if ('type' in target) return target.type;
        if (e.kind === 'Name') missingName(this, e.name, e.loc, ctx);
        return UNKNOWN;
      }
      case 'This':
        return ctx.owner && ctx.instance ? classType(this, ctx.owner) : UNKNOWN;
      case 'Super':
        return UNKNOWN;
      case 'New':
        return newExpr(this, e, ctx);
      case 'CtorCall':
        constructorChain(this, e, e.args.map((a) => this.expr(a, ctx)), ctx);
        return VOID;
      case 'Call':
        return call(this, e, ctx);
      case 'Binary':
        return binary(this, e, ctx);
      case 'Unary': {
        const t = this.expr(e.operand, ctx);
        return e.op === '!' ? named('Boolean') : t;
      }
      case 'Update':
        return this.expr(e.target, ctx);
      case 'Assign':
        return assignExpr(this, e, ctx);
      case 'Conditional': {
        condition(this, e.cond, ctx);
        const a = this.expr(e.then, ctx);
        const b = this.expr(e.else, ctx);
        return sameStatic(a, b) ? a : UNKNOWN;
      }
      case 'Cast':
        this.expr(e.value, ctx);
        return this.resolveRef(e.type, ctx.owner);
      case 'InstanceOf':
        instanceOf(this, e, ctx);
        return named('Boolean');
      case 'TypeLiteral':
        refuseSystemName(this, e.type);
        return nativeNamed(this, 'Type');
      case 'Index': {
        const list = this.expr(e.target, ctx);
        this.expr(e.index, ctx);
        return list.kind === 'named' && isNamed(list, 'List') ? (list.args[0] ?? UNKNOWN) : UNKNOWN;
      }
      case 'Unsupported':
        return UNKNOWN;
    }
  }

  resolveRef(t: A.TypeRef, from: UserClass | undefined): StaticType {
    refuseSystemName(this, t);
    const key = t.name.toLowerCase().replace(/^system\./, '');
    const primitive = PRIMITIVES[key];
    if (primitive) return named(primitive);
    if (key === 'object') return named('Object');
    const user = this.table.lookup(t.name, from);
    if (user) return classType(this, user);
    const native = this.natives.findClass(t.name);
    if (native) return named(qualifiedNative(native, t.name), t.args.map((a) => this.resolveRef(a, from)));
    const sobject = sobjectDescribe(this, t.name);
    if (sobject) return sobjectType(sobject);
    if (isInvalidType(this, t, from)) this.report(`Invalid type: ${t.name}`, t.loc);
    return UNKNOWN;
  }

  assignable(from: StaticType, to: StaticType): 'yes' | 'no' | 'maybe' {
    if (from.kind === 'unknown' || to.kind === 'unknown') return 'maybe';
    if (from.kind === 'null') return to.kind === 'void' ? 'no' : 'yes';
    if (from.kind === 'void' || to.kind !== 'named') return 'maybe';
    if (isNamed(to, 'Object')) return 'yes';
    const fu = from.user;
    const tu = to.user;
    if (fu && tu) {
      if (this.table.isSubtype(fu, tu)) return 'yes';
      const concrete = (c: UserClass) => c.decl.typeKind !== 'interface';
      return concrete(fu) && concrete(tu) ? 'no' : 'maybe';
    }
    if (genericInterfaceMismatch(this, from, to)) return 'no';
    if (fu || tu) return isPrimitive(fu ? to : from) ? 'no' : 'maybe';
    if (refusedScalars(from, to)) return 'no';
    if (isPrimitive(from) && isPrimitive(to)) {
      if (from.name === to.name) return 'yes';
      const a = numericRank(from);
      const b = numericRank(to);
      if (a >= 0 && b >= 0) return a >= 2 && b >= 2 ? 'maybe' : a < b ? 'yes' : 'no';
      return 'no';
    }
    if (isPrimitive(from) || isPrimitive(to)) {
      const other = isPrimitive(from) ? to : from;
      return ['list', 'set', 'map'].includes(other.name.toLowerCase()) ? 'no' : 'maybe';
    }
    if (areNamesakes(from, to)) return 'no';
    return sameStatic(from, to) ? 'yes' : 'maybe';
  }
}

export function signature(m: A.MethodDecl, owner: string): string {
  return `${m.returnType ? typeRefText(m.returnType) : 'void'} ${owner}.${m.name}(${m.params.map((p) => typeRefText(p.type)).join(', ')})`;
}

export function typeRefText(t: A.TypeRef): string {
  return t.args.length ? `${t.name}<${t.args.map(typeRefText).join(',')}>` : t.name;
}

export function hasUnknown(t: StaticType): boolean {
  return t.kind === 'unknown' || (t.kind === 'named' && t.args.some(hasUnknown));
}

export function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '<') depth++;
    else if (s[i] === '>') depth--;
    else if (s[i] === ',' && depth === 0) {
      out.push(s.slice(start, i));
      start = i + 1;
    }
  }
  out.push(s.slice(start));
  return out;
}

