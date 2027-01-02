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
  isTextOrId,
  takesChildRecords,
  refusesTextAndId,
  named,
  areNamesakes,
  sobjectType,
  numericRank,
  sameStatic,
  type StaticType,
} from './types/static-type.ts';
import { checkClass, checkMethod } from './classes/declarations.ts';
import { checkLoadedClass, type CheckCache } from './walk/cache.ts';
import { assignExpr, block } from './walk/statements.ts';
import type { ProjectNames } from './classes/project-names.ts';
import { missingName, targetOf, binary, castExpr, conditional, instanceOf, newExpr } from './walk/expressions.ts';
import { call } from './walk/calls.ts';
import { unknownRead, unknownStore } from './walk/unknown-names.ts';
import { unaryExpr, updateExpr } from './walk/operands.ts';
import { constructorChain } from './types/user-overloads.ts';
import type { NativeUse } from './references/missing-members.ts';
import { soql, sobjectDescribe } from './database/soql.ts';
import { sosl } from './database/sosl.ts';
import { refuseReservedName } from './classes/reserved-names.ts';
import { shownType } from './types/conversions.ts';
import { refuseUntypedCollection } from './types/narrowing.ts';
import { DECLARATION, UNRANKED } from './classes/problem-order.ts';
import { genericFits, isInvalidType, isPrimitiveBesideException, refuseSystemName, classType, nativeNamed, genericInterfaceMismatch, qualifiedNative, enumName, platformEnum } from './types/typing.ts';
export interface NativeSig {
  readonly params: readonly string[];
  returns: string;
  readonly removed?: number;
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
  declaredNames?: ReadonlyMap<string, string>;
  noInequality?: true;
  noClone?: true;
  constructors?: readonly { readonly params: readonly string[] }[];
  exactConstructors?: boolean;
  hiddenConstructors?: readonly (readonly string[])[];
  notConstructible?: true;
  abstractClass?: true;
  takesNullLiteral?: true;
  namespace?: string;
  readOnlyFields?: ReadonlySet<string>;
  unreadableFields?: ReadonlySet<string>;
  enumConstants?: readonly { native?: unknown }[];
  getters?: ReadonlyMap<string, { type: string }>;
  fields?: ReadonlyMap<string, { type: string }>;
  properties?: ReadonlyMap<string, { type: string; final?: true }>;
  staticLookup?: unknown;
  memberLookup?: unknown;
}

export interface NativeTypes {
  findClass(name: string): NativeTypeInfo | undefined;
  namespaceRequired(written: string): boolean;
  lineage(cls: NativeTypeInfo | undefined): readonly NativeTypeInfo[];
  typeNames(cls: NativeTypeInfo | undefined): ReadonlySet<string>;
}

export interface CompileProblem {
  message: string;
  loc: A.Loc;
  rank?: number;
  gap?: string;
}

export type StaticTypes = WeakMap<A.Expr, StaticType>;

interface InheritedConstructor {
  readonly kind: 'InheritedConstructor';
  readonly signature: readonly string[];
}

export type ConstructorChoice = A.ConstructorDecl | InheritedConstructor;

export type Choices = WeakMap<A.Expr, A.MethodDecl | ConstructorChoice>;

export interface MissingField {
  object: string;
  field: string;
  written?: string;
  loc: A.Loc;
}

export interface MissingName {
  name: string;
  loc: A.Loc;
}

export interface CheckResult {
  problems: CompileProblem[];
  missingFields: MissingField[];
  missingNames: MissingName[];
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

  shadows(name: string): boolean {
    return this.has(name) || (!!this.parent && !this.parent.topLevel && this.parent.shadows(name));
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
  initializing?: A.Loc;
  returns?: Returns;
  chain?: A.Expr;
  loop?: true;
  accessor?: true;
}

export type Returns = StaticType | 'constructor' | 'initializer' | 'trigger';

export type Target = { type: StaticType } | { cls: UserClass } | { native: NativeTypeInfo } | { foreign: true };

export class Checker {
  problems: CompileProblem[] = [];
  missingFields: MissingField[] = [];
  missingNames: MissingName[] = [];
  nativeUse: NativeUse = { uses: 0, unresolved: 0, missing: [] };
  table: ClassTable;
  scriptMethods = new Map<string, A.MethodDecl[]>();
  topLevelNames = new Set<string>();
  invalid = new WeakSet<A.TypeRef>();
  stored = new WeakSet<A.Expr>();
  readonly types: StaticTypes;
  readonly choices: Choices;
  readonly cache: CheckCache | undefined;
  readonly orgTypes: OrgSchema | undefined;
  asUser = false;
  private rank = UNRANKED;
  get hidesFields(): boolean {
    return this.asUser && !!this.orgTypes?.hidesFields;
  }

  readonly labels?: ReadonlyMap<string, string>;

  readonly flows?: ReadonlySet<string>;

  readonly names?: ProjectNames;

  readonly natives: NativeTypes;

  constructor(
    loaded: Map<string, UserClass>,
    natives: NativeTypes,
    options: { types?: StaticTypes; choices?: Choices; orgTypes?: OrgSchema; labels?: ReadonlyMap<string, string>; flows?: ReadonlySet<string>; names?: ProjectNames; cache?: CheckCache } = {},
  ) {
    this.flows = options.flows;
    this.names = options.names;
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
    this.rank = UNRANKED;
    for (const cls of new Set(only)) if (!cls.outer) checkLoadedClass(this, cls);
    return this.result();
  }

  checkAnonymous(unit: A.AnonymousUnit): CheckResult {
    return this.checkUnit(unit, true);
  }

  checkTrigger(decl: A.TriggerDecl): CheckResult {
    return this.checkUnit(decl.unit, false, 'trigger');
  }

  checkUnit(unit: A.AnonymousUnit, asUser: boolean, returns?: Returns): CheckResult {
    const script = new Map(unit.classes.flatMap((d) => allClasses(buildClass(d))));
    this.table = new ClassTable(this.table.loaded, script);
    this.asUser = asUser;
    this.rank = UNRANKED;
    this.scriptMethods = groupMethods(unit.methods);
    for (const m of unit.methods) for (const p of m.params) refuseReservedName(this, p.name, p.loc);
    for (const s of unit.body.stmts) if (s.kind === 'LocalVar') for (const d of s.decls) this.topLevelNames.add(d.name.toLowerCase());
    for (const cls of script.values()) if (!cls.outer) checkClass(this, cls, false, true);
    for (const m of unit.methods) checkMethod(this, m, undefined);
    this.rank = UNRANKED;
    block(this, unit.body, { instance: false, scope: new Scope(null, true), scriptBody: true, returns }, true);
    return this.result();
  }

  result(): CheckResult {
    const problems = this.problems.splice(0).sort((a, b) => (a.rank ?? UNRANKED) - (b.rank ?? UNRANKED) || a.loc.line - b.loc.line || a.loc.col - b.loc.col);
    const nativeUse = this.nativeUse;
    this.nativeUse = { uses: 0, unresolved: 0, missing: [] };
    return { problems, missingFields: this.missingFields.splice(0), missingNames: this.missingNames.splice(0), nativeUse, types: this.types, choices: this.choices };
  }

  report(message: string, loc: A.Loc, rank = this.rank) {
    this.problems.push({ message, loc, rank });
  }

  gap(feature: string, loc: A.Loc) {
    this.problems.push({ message: `not implemented: ${feature}`, loc, rank: this.rank, gap: feature });
  }

  private structuralProblems = 0;

  structural(check: () => void) {
    const before = this.problems.length;
    check();
    this.structuralProblems += this.problems.length - before;
  }

  bodiesAfterDeclarations(check: () => void) {
    const before = this.problems.length;
    this.structuralProblems = 0;
    check();
    if (this.structuralProblems) this.problems.push(...this.problems.splice(before).filter((p) => p.rank === DECLARATION));
  }

  rankFrom(rank: number) {
    this.rank = rank;
  }

  ranked(rank: number, check: () => void) {
    const outside = this.rank;
    this.rank = rank;
    check();
    this.rank = outside;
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
        sosl(this, e, ctx);
        return UNKNOWN;
      case 'Name':
      case 'Dot': {
        const target = targetOf(this, e, ctx);
        if ('type' in target) return target.type;
        if (e.kind === 'Name') missingName(this, e.name, e.loc, ctx);
        else if (this.stored.has(e)) unknownStore(this, e, ctx);
        else unknownRead(this, e, ctx);
        return UNKNOWN;
      }
      case 'This':
        if (ctx.owner && !ctx.instance) this.report('This cannot be referenced in a static context', e.loc);
        return ctx.owner && ctx.instance ? classType(this, ctx.owner) : UNKNOWN;
      case 'Super':
        return UNKNOWN;
      case 'New':
        return newExpr(this, e, ctx);
      case 'CtorCall':
        if (ctx.chain !== e) this.report(`Call to '${e.which}()' must be the first statement in a constructor method`, e.loc);
        constructorChain(this, e, e.args.map((a) => this.expr(a, ctx)), ctx);
        return VOID;
      case 'Call':
        return call(this, e, ctx);
      case 'Binary':
        return binary(this, e, ctx);
      case 'Unary':
        return unaryExpr(this, e, ctx);
      case 'Update':
        return updateExpr(this, e, ctx);
      case 'Assign':
        return assignExpr(this, e, ctx);
      case 'Conditional':
        return conditional(this, e, ctx);
      case 'Cast':
        return castExpr(this, e, ctx);
      case 'InstanceOf':
        instanceOf(this, e, ctx);
        return named('Boolean');
      case 'TypeLiteral':
        refuseSystemName(this, e.type);
        refuseUntypedCollection(this, e.type, ctx.owner);
        return nativeNamed(this, 'Type');
      case 'Index': {
        const list = this.expr(e.target, ctx);
        this.expr(e.index, ctx);
        if (list.kind === 'named' && !isNamed(list, 'List')) this.report(`Expression must be a list type: ${shownType(this, list)}`, e.loc);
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
    if (native && (/^system\./i.test(t.name) || !this.natives.namespaceRequired(t.name))) return named(native.enumConstants ? enumName(native) : qualifiedNative(native, t.name), t.args.map((a) => this.resolveRef(a, from)));
    const sobject = sobjectDescribe(this, t.name);
    if (sobject) return sobjectType(sobject);
    if (isInvalidType(this, t, from)) this.report(`Invalid type: ${t.name}`, t.loc);
    return UNKNOWN;
  }

  assignable(from: StaticType, to: StaticType): 'yes' | 'no' | 'maybe' {
    if (from.kind === 'unknown' || to.kind === 'unknown') return 'maybe';
    if (from.kind === 'null') return to.kind === 'void' ? 'no' : 'yes';
    if (from.kind === 'void' || to.kind !== 'named') return 'maybe';
    if (isNamed(to, 'Object') || takesChildRecords(from, to)) return 'yes';
    const constantOf = platformEnum(this, from);
    if (constantOf) {
      const target = platformEnum(this, to);
      if (target) return target === constantOf ? 'yes' : 'no';
      if (isPrimitive(to)) return 'no';
    }
    if (isPrimitive(from) && platformEnum(this, to)) return 'no';
    const fu = from.user;
    const tu = to.user;
    if (fu && tu) {
      if (this.table.isSubtype(fu, tu)) return 'yes';
      const concrete = (c: UserClass) => c.decl.typeKind !== 'interface';
      return concrete(fu) && concrete(tu) ? 'no' : 'maybe';
    }
    const generic = genericFits(this, from, to);
    if (generic !== undefined) return generic ? 'yes' : 'no';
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
    if (isTextOrId(from) && refusesTextAndId(to)) return 'no';
    if (isPrimitiveBesideException(this, from, to)) return 'no';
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

