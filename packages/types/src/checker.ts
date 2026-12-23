// The type checker: finds the compile errors an org would report, and gives
// every expression a static type the interpreter can read.
//
// It reports only what it is sure of. Wherever its knowledge has a gap (a
// platform class the stdlib does not describe, a superclass that is not user
// code), the type is `unknown` and nothing is reported. A false compile error
// would stop code the org runs, so soundness wins over coverage.

import type * as A from '@napex/parser';
import type { OrgSchema } from '@napex/plugin-api';
import { ClassTable, allClasses, buildClass, groupMethods, type UserClass } from './classes.ts';
import {
  NULL,
  PRIMITIVES,
  UNKNOWN,
  VOID,
  isNamed,
  isPrimitive,
  named,
  areNamesakes,
  sobjectType,
  numericRank,
  sameStatic,
  type StaticType,
} from './static-type.ts';
import { checkClass, checkMethod } from './checker/declarations.ts';
import { checkLoadedClass, type CheckCache } from './checker/cache.ts';
import { assignExpr, block, condition } from './checker/statements.ts';
import { missingName, targetOf, binary, instanceOf, newExpr } from './checker/expressions.ts';
import { call } from './checker/calls.ts';
import { constructorChain } from './checker/user-overloads.ts';
import type { NativeUse } from './checker/missing-members.ts';
import { soql, sobjectDescribe } from './checker/soql.ts';
import { isInvalidType, classType, nativeNamed, genericInterfaceMismatch, qualifiedNative } from './checker/typing.ts';
/** A native method's signature, as the plugin API declares it. */
export interface NativeSig {
  params: string[];
  returns: string;
}

/** What the checker needs to know about a native class. The runtime's registry provides it. */
export interface NativeTypeInfo {
  name: string;
  statics: Map<string, NativeSig[]>;
  instance: Map<string, NativeSig[]>;
  typeParams: string[];
  /** Removed static methods, lowercase name → the last API version that had them. */
  removedStatics?: Map<string, number>;
  /** Static methods that do not exist on the platform, lowercase. */
  absentStatics?: Set<string>;
  /** Every method name Apex documents for the class, lowercase. Present means another name is a compile error, unless it is built. */
  documentedMethods?: Set<string>;
  noInequality?: true;
  /** The constructors, and whether they are all of them (`new` with others is a compile error). */
  constructors?: { params: string[] }[];
  exactConstructors?: boolean;
  namespace?: string;
  /** Fields Apex code may not assign, lowercase. */
  readOnlyFields?: Set<string>;
  /** An enum's constants: its values have `name()` and `ordinal()`, and the enum `values()` and `valueOf()`. */
  enumConstants?: readonly { native?: unknown }[];
  /** Read-only instance properties, by lowercase name. Present means another name is a compile error. */
  getters?: ReadonlyMap<string, { type: string }>;
  /** Public instance fields and static properties, by lowercase name. */
  fields?: ReadonlyMap<string, unknown>;
  properties?: ReadonlyMap<string, unknown>;
  /** Present when the class has members named by data, which only a run can tell. */
  staticLookup?: unknown;
  memberLookup?: unknown;
}

export interface NativeTypes {
  findClass(name: string): NativeTypeInfo | undefined;
  /** The class, then its native superclasses. */
  lineage(cls: NativeTypeInfo | undefined): readonly NativeTypeInfo[];
  /** The lowercase names of the class and of what it is a subtype of. */
  typeNames(cls: NativeTypeInfo | undefined): ReadonlySet<string>;
}

export interface CompileProblem {
  message: string;
  loc: A.Loc;
}

/** Static types by expression node. */
export type StaticTypes = WeakMap<A.Expr, StaticType>;

/**
 * The method or constructor a call takes, by its `CallExpr`, `NewExpr` or `CtorCallExpr`; a call the checker cannot decide has none,
 * and the interpreter chooses from the run-time values (docs/explanation/design/language.md).
 */
export type Choices = WeakMap<A.Expr, A.MethodDecl | A.ConstructorDecl>;

/** A field the code reads or writes on an object whose describe does not list it, noted whether or not the org's message for it is known (docs/explanation/design/project.md). */
export interface MissingField {
  object: string;
  field: string;
  /** The name as the code wrote it, when `field` is not it: `Boss__r` for the lookup `Boss__c`. */
  written?: string;
  loc: A.Loc;
}

export interface CheckResult {
  /** In source order; the org reports the first. */
  problems: CompileProblem[];
  /** The fields the schema lacks that the code reaches, for `napex check`; a run reports only the problems. */
  missingFields: MissingField[];
  /** The native members the code uses and the registry lacks, for `napex gaps` (docs/explanation/design/language.md). */
  nativeUse: NativeUse;
  types: StaticTypes;
  choices: Choices;
}

/** A user method found by name, with the class whose code declares it. */
export interface Candidate {
  m: A.MethodDecl;
  /** undefined for the anonymous script's own methods. */
  owner: UserClass | undefined;
}

export class Scope {
  private readonly vars = new Map<string, StaticType>();
  readonly parent: Scope | null;
  /** The top level of an anonymous script, where locals behave as fields ("Duplicate field", "Illegal forward reference"). */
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
  /** The class whose code this is; undefined for the anonymous script and its methods. */
  owner?: UserClass;
  /** Whether `this` exists. */
  instance: boolean;
  scope: Scope;
  /** Code of the anonymous script's own body (not its methods or classes). */
  scriptBody: boolean;
}

/** What the left side of a dot denotes. */
export type Target = { type: StaticType } | { cls: UserClass } | { native: NativeTypeInfo } | { foreign: true };

/**
 * The checker's state, public API and the expression dispatch. The rest lives
 * in ./checker/*.ts as functions that take the checker first, so its fields
 * are not private.
 */
export class Checker {
  problems: CompileProblem[] = [];
  missingFields: MissingField[] = [];
  nativeUse: NativeUse = { uses: 0, unresolved: 0, missing: [] };
  table: ClassTable;
  scriptMethods = new Map<string, A.MethodDecl[]>();
  /** Names declared at the top level of the script, lowercase. */
  topLevelNames = new Set<string>();
  /** Written types already reported as invalid: a type is resolved each time its variable is used. */
  invalid = new WeakSet<A.TypeRef>();
  /** Static types by expression, e.g. from an earlier checkLoaded(); new ones are added to it. */
  readonly types: StaticTypes;
  /** The overload each call takes; kept and added to as `types` is. */
  readonly choices: Choices;
  /** The session's kept checks of loaded classes, if it keeps them (checker/cache.ts). */
  readonly cache: CheckCache | undefined;
  readonly orgTypes: OrgSchema | undefined;
  /**
   * Checking anonymous Apex: it compiles as the user running it, who sees the
   * fields the mirror's describe showed, not the hidden ones (case sobjects/041).
   */
  asUser = false;
  /** Anonymous Apex of a schema that hides fields: the hidden ones do not exist. */
  get hidesFields(): boolean {
    return this.asUser && !!this.orgTypes?.hidesFields;
  }

  /** The project's custom labels by lowercase name; undefined when the project has no labels source. */
  readonly labels?: ReadonlyMap<string, string>;

  /** The API names, lowercase, of the project's active flows; undefined when the run was given none (then `Flow.Interview.<Name>` is not judged). */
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

  /** Checks loaded classes: declarations, then member bodies. */
  checkLoaded(): CheckResult {
    this.asUser = false;
    // Inner classes are checked through their outer class.
    for (const cls of new Set(this.table.loaded.values())) if (!cls.outer) checkLoadedClass(this, cls);
    return this.result();
  }

  checkAnonymous(unit: A.AnonymousUnit): CheckResult {
    return this.checkUnit(unit, true);
  }

  /** Checks a trigger's body. It is org code: it sees every field, as classes do. */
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

  /** This check's problems; the next check starts empty. */
  result(): CheckResult {
    const problems = this.problems.splice(0).sort((a, b) => a.loc.line - b.loc.line || a.loc.col - b.loc.col);
    const nativeUse = this.nativeUse;
    this.nativeUse = { uses: 0, unresolved: 0, missing: [] };
    return { problems, missingFields: this.missingFields.splice(0), nativeUse, types: this.types, choices: this.choices };
  }

  report(message: string, loc: A.Loc) {
    this.problems.push({ message, loc });
  }

  // ---------- Declarations ----------

  // ---------- Statements ----------

  // ---------- Expressions ----------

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
        // A List of rows, or one row when assigned to an SObject (soql/004): left unknown.
        return UNKNOWN;
      case 'Sosl':
        if (e.find) this.expr(e.find, ctx);
        return UNKNOWN;
      case 'Name':
      case 'Dot': {
        const target = targetOf(this, e, ctx);
        if ('type' in target) return target.type;
        // A type used as a value.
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

  // ---------- Types ----------

  /** A written type as seen from code in `from`. unknown when it names nothing the checker knows. */
  resolveRef(t: A.TypeRef, from: UserClass | undefined): StaticType {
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

  /**
   * Whether a value of type `from` can be assigned to `to`: 'no' only when
   * certain, so 'maybe' covers everything the checker cannot decide.
   */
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

/** As compile errors print a method: "Integer Sub.value(String, Integer)" (types/008, 009). */
export function signature(m: A.MethodDecl, owner: string): string {
  return `${m.returnType ? formatRef(m.returnType) : 'void'} ${owner}.${m.name}(${m.params.map((p) => formatRef(p.type)).join(', ')})`;
}

export function formatRef(t: A.TypeRef): string {
  return t.args.length ? `${t.name}<${t.args.map(formatRef).join(',')}>` : t.name;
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

