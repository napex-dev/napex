// Runs Apex: compiles the AST from @napex/parser to closures, and holds the state of a run (docs/explanation/design/language.md).

import type * as A from '@napex/parser';
import {
  ApexException,
  NotImplementedError,
  boolean,
  decimal,
  Decimal,
  double,
  integer,
  long,
  nullPointer,
  ref,
  string,
  typeNameOf,
  typeValue,
  type ApexObject,
  type AsyncKind,
  type Census,
  type FeatureParameter,
  type FlowRunnerPort,
  type OrgSchema,
  type SObjectDescribe,
  type ApexType,
  type NativeContext,
  type UserSettings,
  DEFAULT_USER,
  type SourceLoc,
  type StackFrame,
  type Value,
  type SeedRecord,
} from '@napex/plugin-api';
import { accepts, type NativeClass, type NativeRegistry } from './registry.ts';
import { allClasses, buildClass, groupMethods, type Choices, type StaticTypes, type UserClass } from '@napex/types';
import { acceptsObject } from './interpreter/accepts.ts';
import { runScript } from './interpreter/bodies.ts';
import { callMethod, invoke, callStack } from './interpreter/calls.ts';
import { pastGaps, skippingGaps } from './interpreter/census.ts';
import { assignCode, updateCode } from './interpreter/compile-assign.ts';
import { callCode } from './interpreter/compile-calls.ts';
import { dotCode, indexCode, nameCode } from './interpreter/compile-names.ts';
import { newCode } from './interpreter/compile-new.ts';
import { binaryCode, testCode, unaryCode } from './interpreter/compile-operators.ts';
import { block, doWhile, forEach, forStmt, ifStmt, localVar, probedStmt, returnStmt, switchStmt, throwStmt, tryStmt, whileStmt } from './interpreter/compile-statements.ts';
import { BREAK, CONTINUE, NORMAL, linked, type Build, type Code, type Run } from './interpreter/compiled.ts';
import { nativeContext } from './interpreter/context.ts';
import type { Hits } from './interpreter/hits.ts';
import { probedExpr } from './interpreter/probes.ts';
import { dmlStmt, runAsStmt } from './interpreter/dml-statements.ts';
import { exceptionObject } from './interpreter/exceptions.ts';
import { ready } from './interpreter/objects.ts';
import { soqlCode } from './interpreter/soql.ts';
import { soslCode } from './interpreter/sosl.ts';
import { stubTrace } from './interpreter/stubs.ts';
import { cast, classLiteralType, instanceOf } from './interpreter/typing.ts';
import { World } from './interpreter/world.ts';

export { allClasses, buildClass, groupMethods, qualifiedName, type UserClass } from '@napex/types';

export interface DebugLine {
  line: number;
  level: string;
  message: string;
}

/**
 * Apex's call-stack limit. Observed in a scratch org (cases core/028-030): an
 * anonymous script starts at depth 2, every user or native method call adds one,
 * and the call that would reach 1001 throws an uncatchable LimitException.
 */
export const MAX_STACK_DEPTH = 1000;
const ANONYMOUS_BASE_DEPTH = 2;

/** The native state of an enum constant. Enum constants are objects, one per constant per transaction. */
export interface EnumConstant {
  name: string;
  ordinal: number;
}

/** A method found on a class or one of its superclasses, with the class that declares it. */
export interface FoundMethod {
  m: A.MethodDecl;
  owner: UserClass;
}

/** Something that can be read and assigned: a local, a field, a property. */
export interface Place {
  type: A.TypeRef;
  get(): Value;
  set(v: Value): void;
  /**
   * A parent record reached through a relationship field (`c.Account`). A
   * field read through it while it is null is null, not an error (cases
   * sobjects/019, 028).
   */
  parent?: true;
}

/** One run of a body: a method, constructor, accessor, initializer or script. */
export interface Frame {
  /** The class whose code is running; undefined for the anonymous script. */
  readonly owner: UserClass | undefined;
  /** `this`; undefined in static code. */
  readonly self: ApexObject | undefined;
  /** The local variables, by slot (interpreter/compiled.ts). */
  readonly locals: Value[];
  /** What a `return` returned. */
  ret: Value;
}

/** A place in the source and the frame that runs it. */
export interface CodeFrame {
  readonly f: Frame;
  readonly b: Build;
}

/** A type named in source, resolved: a catch clause's type, later instanceof and casts. */
export type ResolvedType = { user: UserClass } | { native: NativeClass } | { sobject: SObjectDescribe };

/** Where a `new` expression ran: what the native part of a user object records. */
export interface Origin {
  loc: SourceLoc;
  stack: StackFrame[];
}

/** A frame of user code on the Apex call stack. */
interface CallFrame {
  /** As Apex prints it in stack traces; null when unknown (docs/explanation/design/language.md). */
  name: string | null;
  /** Where the caller was when it made the call. */
  callSite: SourceLoc;
  /** The class whose code runs in the frame: its sharing keyword decides what record access the code has (docs/explanation/design/access.md). */
  owner?: UserClass;
}

/**
 * Exceptions of these types are never caught by a catch clause, not even
 * `catch (Exception e)`, and finally blocks do not run (cases core/029,
 * exceptions/035, 037, 038). Some FinalExceptions are too, but by flag on the
 * exception (ApexException.uncatchable), not by type.
 */
const UNCATCHABLE_TYPES = new Set(['system.limitexception', 'system.assertexception']);

export function isUncatchable(e: ApexException): boolean {
  return e.uncatchable || UNCATCHABLE_TYPES.has(e.type.toLowerCase());
}

/** A trigger and the API version it was saved at. */
export type LoadedTrigger = A.TriggerDecl & { apiVersion?: number | null };

/** A trigger that ends in an exception no Apex catches: a FinalException ends the trigger as the DML's error (case triggers/009). */
export function endsTriggerAsDmlError(e: unknown): e is ApexException {
  return e instanceof ApexException && (e.type.toLowerCase() === 'system.finalexception' || !isUncatchable(e));
}

/** What a run is given besides the natives and the classes: the checker's types, the org's schema and data, who runs, and the project's labels. */
export interface InterpreterOptions {
  types?: StaticTypes;
  choices?: Choices;
  schema?: OrgSchema;
  orgData?: readonly SeedRecord[];
  /** The 15-character Ids of every seed record, seen by the run or not (NativeContext.orgHolds). */
  existingIds?: ReadonlySet<string>;
  test?: boolean;
  /** A transaction of a live org (docs/explanation/design/preview.md): its Id counters, which outlive it. */
  liveIds?: Map<string, number>;
  triggers?: readonly LoadedTrigger[];
  user?: UserSettings;
  labels?: ReadonlyMap<string, string>;
  featureParameters?: ReadonlyMap<string, FeatureParameter>;
  /** The project's own Visualforce pages by lowercase name (NativeContext.hasPage). */
  pages?: ReadonlySet<string>;
  /** The Flow runner of the project's flows (spec #52); without one, a save that an active flow runs on stops with a Gap. */
  flowRunner?: FlowRunnerPort;
  census?: Census;
  /** A coverage run (docs/explanation/design/coverage.md): where what runs is recorded. */
  hits?: Hits;
  warn?: (message: string) => void;
  /** What has been worked out about the classes, shared by the runs over them; the run makes its own without it. */
  world?: World;
}

/**
 * One run: its state and entry points. The statement and expression dispatch
 * (`compileStmt`, `compileExpr`) turns source into closures that take the run
 * first. The rest of the work lives in ./interpreter/*.ts as functions that
 * take the interpreter first; they read and write its fields, so the fields
 * are not private. Nothing outside this package sees the class's fields:
 * index.ts exposes only the runtime API.
 */
export class Interpreter {
  readonly debugLog: DebugLine[] = [];
  /** Whether Test.createStub was called in this run: a failure's stack trace then starts with "External entry point" (docs: interpreter/stubs.ts). */
  stubbing = false;
  /** Plugins' state for this run (NativeContext.runState): the org's records, for one. */
  readonly runStates = new Map<object, { value: unknown; carry?: (state: any) => unknown }>();
  /** Methods declared in the anonymous script; unqualified calls in script code resolve here. */
  scriptMethods = new Map<string, A.MethodDecl[]>();
  /** The anonymous script's or trigger's own code and variables, which its methods see (case dml/092). */
  script: CodeFrame | undefined;
  /** The loaded classes. */
  readonly base: World;
  /** The loaded classes, with those the running script or trigger declares. */
  world: World;
  depth = ANONYMOUS_BASE_DEPTH;
  /** Static field and auto-property storage per class, by declared name. Lives for one transaction. */
  readonly staticStore = new Map<UserClass, Map<string, Value>>();
  /** Enum constants per enum, created on first use. */
  readonly enumStore = new Map<UserClass, ApexObject[]>();
  /** Classes whose static initialization has begun, superclasses' too (interpreter/objects.ts). */
  readonly readied = new Set<UserClass>();
  /** Identity hash codes for objects without a hashCode() override. */
  readonly identityHashes = new WeakMap<ApexObject, number>();
  nextIdentityHash = 1;
  /** The latest place in the source that could raise or call: an error's location, and a frame's line in stack traces. */
  here: SourceLoc = { file: '<anonymous>', line: 0, col: 0 };
  /** The code that made the latest static native call: where Database.query finds its locals to bind. */
  callerFrame: CodeFrame | undefined;
  /** User code frames, outermost first. */
  readonly frames: CallFrame[] = [];
  /** The call stack where a native-raised exception first met a source location (docs/explanation/design/language.md). */
  readonly raisedStacks = new WeakMap<ApexException, StackFrame[]>();
  /** Async jobs queued in this run and not yet run, in order (docs/explanation/design/tests.md). */
  readonly jobs: { kind: AsyncKind; run: (ctx: NativeContext) => void; loc: SourceLoc; seq: number; name?: string; failed?: (ctx: NativeContext) => void }[] = [];
  /** How many jobs this run has queued, for Database.rollback's marks. */
  jobSeq = 0;
  /** The kind of async job running now. */
  asyncKind: AsyncKind | null = null;

  /** Static types from the type checker; empty when the code was not checked. */
  readonly types: StaticTypes;
  /** The overload the type checker chose for each call it could decide (docs/explanation/design/language.md). */
  readonly choices: Choices;
  /** The org's SObjects, from its mirror. Without it, SObject types are gaps. */
  readonly schema?: OrgSchema;
  /** The org's existing records this run sees (NativeContext.orgData, docs/explanation/design/data.md). */
  readonly orgData: readonly SeedRecord[];
  readonly existingIds: ReadonlySet<string>;
  /** A test method or @TestSetup, not anonymous Apex (NativeContext.runningTest). */
  readonly test: boolean;
  /** A transaction of a live org (NativeContext.runningLive). */
  readonly liveIds?: Map<string, number>;
  /** The loaded triggers, in load order (docs/explanation/design/saves.md). */
  readonly triggers: readonly LoadedTrigger[];
  /** The API version of the trigger whose statements are running, if its meta file says it. */
  triggerVersion?: number;
  /** The running user's time zone and locale (NativeContext.user). */
  readonly user: UserSettings;
  /** The project's custom labels by lowercase name; undefined without a labels source. */
  readonly labels?: ReadonlyMap<string, string>;
  /** The project's feature parameters by lowercase name (NativeContext.featureParameters). */
  readonly featureParameters?: ReadonlyMap<string, FeatureParameter>;
  /** The project's own Visualforce pages by lowercase name. */
  readonly pages?: ReadonlySet<string>;
  /** The Flow runner (NativeContext.flowRunner); undefined without flows. */
  readonly flowRunner?: FlowRunnerPort;
  /** The gap census of a census run (docs/explanation/design/tests.md): a Gap is recorded and the run goes on. Absent in every other run. */
  readonly census?: Census;
  /** What a coverage run hit (docs/explanation/design/coverage.md); absent in every other run. */
  readonly hits?: Hits;
  /** Where a warning about the run goes (NativeContext.warn); nowhere when not given. */
  readonly warn?: (message: string) => void;

  readonly natives: NativeRegistry;
  /** The loaded classes by lowercase name. */
  readonly classes: Map<string, UserClass>;
  /** Loaded classes and inner classes looked up by their own lowercase name, the first of each (interpreter/overload-types.ts). */
  readonly byOwnName = new Map<string, UserClass | null>();

  constructor(natives: NativeRegistry, classes: Map<string, UserClass>, options: InterpreterOptions = {}) {
    this.natives = natives;
    this.classes = classes;
    this.base = options.world ?? new World(natives, classes);
    this.world = this.base;
    this.types = options.types ?? new WeakMap();
    this.choices = options.choices ?? new WeakMap();
    this.schema = options.schema;
    this.orgData = options.orgData ?? [];
    this.existingIds = options.existingIds ?? new Set();
    this.test = options.test ?? false;
    this.liveIds = options.liveIds;
    this.triggers = options.triggers ?? [];
    this.user = options.user ?? DEFAULT_USER;
    this.labels = options.labels;
    this.featureParameters = options.featureParameters;
    this.pages = options.pages;
    this.flowRunner = options.flowRunner;
    this.census = options.census;
    this.hits = options.hits;
    this.warn = options.warn;
  }

  runAnonymous(unit: A.AnonymousUnit): void {
    this.scriptMethods = groupMethods(unit.methods);
    this.world = this.base.withScript(new Map(unit.classes.flatMap((d) => allClasses(buildClass(d)))));
    this.frames.push({ name: 'AnonymousBlock', callSite: this.here });
    try {
      runScript(this, unit);
    } catch (err) {
      throw this.located(err, this.here);
    } finally {
      this.frames.pop();
    }
  }

  /**
   * Runs a static method with no arguments as the start of a transaction: a
   * test method or a @TestSetup method (docs/explanation/design/tests.md).
   */
  runEntry(cls: UserClass, m: A.MethodDecl): void {
    this.here = m.loc;
    invoke(this, m, [], ready(this, cls));
  }

  /**
   * Runs every queued async job, and the jobs they queue, in order: at
   * Test.stopTest, and when a test method ends (docs/explanation/design/tests.md). Each job runs
   * on a call stack of its own, so a failure's stack trace shows only the job.
   */
  runQueuedJobs(): void {
    for (let job = nextJob(this.jobs); job; job = nextJob(this.jobs)) {
      const [frames, depth, kind, here] = [this.frames.splice(0), this.depth, this.asyncKind, this.here];
      this.asyncKind = job.kind;
      this.here = job.loc;
      this.depth = ANONYMOUS_BASE_DEPTH;
      try {
        job.run(nativeContext(this, job.loc));
      } catch (err) {
        // Raised by the job runner itself, outside any Apex frame of the job: "External entry point".
        if (err instanceof ApexException && !err.object && !this.raisedStacks.has(err)) this.raisedStacks.set(err, callStack(this));
        throw err;
      } finally {
        this.frames.push(...frames);
        [this.depth, this.asyncKind, this.here] = [depth, kind, here];
      }
    }
  }

  /** The run states plugins carry into a test method from @TestSetup. seedStates copies them. */
  carriedStates(): Map<object, { value: unknown; carry?: (state: any) => unknown }> {
    return new Map([...this.runStates].filter(([, s]) => s.carry));
  }

  /** Starts this run with copies of states carried from @TestSetup (carriedStates). */
  seedStates(states: Map<object, { value: unknown; carry?: (state: any) => unknown }>): void {
    for (const [key, s] of states) this.runStates.set(key, { value: s.carry!(s.value), carry: s.carry });
  }

  /**
   * An uncaught exception as a test result reports it: "Type: message", and
   * the stack trace, innermost frame first (docs/explanation/design/tests.md).
   */
  testFailure(err: ApexException): { message: string; stackTrace: string } {
    if (err.bareInTestResult) return { message: err.message, stackTrace: '' };
    if (err.externalEntryOnly) return { message: `${err.type}: ${err.message}`, stackTrace: 'External entry point' };
    const obj = exceptionObject(this, err);
    const trace = callMethod(this, { t: 'Ref', v: obj }, 'getStackTraceString', [], this.here);
    // Raised by the platform with no line and no Apex frame: the org names the platform as the caller (case tests/Tst_Batch).
    const platform = err.loc === null && trace?.t === 'String' && !trace.v;
    return { message: `${err.type}: ${err.message}`, stackTrace: platform ? 'External entry point' : trace?.t === 'String' ? stubTrace(this, err, trace.v) : '' };
  }

  /** Whether a parameter of the named type accepts the value, knowing user class hierarchies. */
  accepts = (param: string, v: Value): boolean => (v === null || v.t !== 'Ref' ? accepts(param, v) : acceptsObject(this, param, v.v));

  /**
   * Runs code for a node: `here` is the node while it runs. Attaches the
   * location to errors raised without one, and records the call stack of
   * native-raised exceptions for their stack trace (docs/explanation/design/language.md).
   */
  withLoc<T>(loc: SourceLoc, fn: () => T): T {
    const outer = this.here;
    this.here = loc;
    try {
      return fn();
    } catch (err) {
      throw this.located(err, loc);
    } finally {
      this.here = outer;
    }
  }

  /** What withLoc does to an error passing through `loc`; returns the error to throw on. */
  located(err: unknown, loc: SourceLoc): unknown {
    if ((err instanceof ApexException && err.loc === undefined) || (err instanceof NotImplementedError && !err.loc)) {
      err.loc = loc;
      if (err instanceof NotImplementedError) err.message = `${err.message} (${loc.file}:${loc.line}:${loc.col})`;
    }
    if (err instanceof ApexException && !err.object && !this.raisedStacks.has(err)) {
      this.raisedStacks.set(err, err.systemCode ? [{ name: null, line: 0, system: true }, ...callStack(this)] : callStack(this));
    }
    return err;
  }
}

/** Compiles a statement. A `LocalVar` declares its variables in `b.names`. */
export function compileStmt(b: Build, s: A.Stmt): Run {
  const run = probedStmt(b, s, stmtRun(b, s));
  return b.census ? skippingGaps(run, s, b) : run;
}

function stmtRun(b: Build, s: A.Stmt): Run {
  switch (s.kind) {
    case 'Block':
      return block(b, s);
    case 'LocalVar':
      return localVar(b, s);
    case 'ExprStmt': {
      const code = compileExpr(b, s.expr);
      return (rt, f) => (code(rt, f), NORMAL);
    }
    case 'If':
      return ifStmt(b, s);
    case 'While':
      return whileStmt(b, s);
    case 'DoWhile':
      return doWhile(b, s);
    case 'For':
      return forStmt(b, s);
    case 'ForEach':
      return forEach(b, s);
    case 'Return':
      return returnStmt(b, s);
    case 'Break':
      return () => BREAK;
    case 'Continue':
      return () => CONTINUE;
    case 'Try':
      return tryStmt(b, s);
    case 'Throw':
      return throwStmt(b, s);
    case 'Dml':
      return dmlStmt(b, s);
    case 'RunAs':
      return runAsStmt(b, s);
    case 'Switch':
      return switchStmt(b, s);
    case 'Unsupported':
      return () => {
        throw new NotImplementedError(s.feature, s.loc);
      };
  }
}

/** Compiles an expression. */
export function compileExpr(b: Build, e: A.Expr): Code {
  const code = probedExpr(b, e, exprCode(b, e));
  return b.census ? pastGaps(code, e) : code;
}

const gapCode = (feature: string, loc: A.Loc): Code => () => {
  throw new NotImplementedError(feature, loc);
};

function exprCode(b: Build, e: A.Expr): Code {
  switch (e.kind) {
    case 'Literal': {
      const v = literal(e);
      return () => v;
    }
    case 'Soql':
      return soqlCode(b, e);
    case 'Sosl':
      return soslCode(b, e);
    case 'Name':
      return nameCode(b, e.name, e.loc);
    case 'Dot':
      return dotCode(b, e, false);
    case 'Index':
      return indexCode(b, e);
    case 'This':
      return b.instance ? (_, f) => ref(f.self!) : gapCode('this outside an instance', e.loc);
    case 'Super':
      return gapCode('super outside a method call', e.loc);
    case 'New':
      return newCode(b, e);
    case 'CtorCall':
      return gapCode(`${e.which}() outside the first statement of a constructor`, e.loc);
    case 'Call':
      return callCode(b, e, false);
    case 'Binary':
      return binaryCode(b, e);
    case 'Unary':
      return unaryCode(b, e);
    case 'Update':
      return updateCode(b, e);
    case 'Assign':
      return assignCode(b, e);
    case 'Conditional': {
      const [cond, then, otherwise] = [testCode(b, e.cond, e.loc), compileExpr(b, e.then), compileExpr(b, e.else)];
      return (rt, f) => (cond(rt, f) ? then(rt, f) : otherwise(rt, f));
    }
    case 'Cast': {
      const value = compileExpr(b, e.value);
      return (rt, f) => {
        const v = value(rt, f);
        rt.here = e.loc;
        return cast(rt, e, v, f.owner, b);
      };
    }
    case 'InstanceOf': {
      const value = compileExpr(b, e.value);
      return (rt, f) => {
        const v = value(rt, f);
        rt.here = e.loc;
        return boolean(instanceOf(rt, e, v, f.owner));
      };
    }
    case 'TypeLiteral': {
      const type = linked(b, (rt, f) => classLiteralType(rt, e.type, f.owner));
      return (rt, f) => {
        rt.here = e.loc;
        return typeValue(type(rt, f));
      };
    }
    case 'Unsupported':
      return gapCode(e.feature, e.loc);
  }
}

/** Takes the next job off the queue: a scheduled job runs after the other queued ones (case tests/Tst_ScheduleMore orderWithQueueable). */
function nextJob<T extends { kind: AsyncKind }>(jobs: T[]): T | undefined {
  const i = jobs.findIndex((j) => j.kind !== 'scheduled');
  return jobs.splice(Math.max(i, 0), 1)[0];
}

/** Fields and properties in source order: the order objects store and print them in. */
export function members(decl: A.ClassDecl): (A.FieldDecl | A.PropertyDecl)[] {
  return [...decl.fields, ...decl.properties].sort((a, b) => a.loc.line - b.loc.line || a.loc.col - b.loc.col);
}

/**
 * The storage key of a field in an object. Fields declared by a superclass are
 * prefixed with its simple name, which is also how Apex prints them:
 * `Square:[Shape.label=shape, size=3]` (cases inherit/004, 030, 035).
 */
export function fieldKey(obj: ApexObject, declaredBy: UserClass, name: string): string {
  return obj.type.name === declaredBy.name ? name : `${declaredBy.decl.name}.${name}`;
}

export function enumConstant(obj: ApexObject): EnumConstant | undefined {
  const n = obj.native as Partial<EnumConstant> | undefined;
  return n && typeof n.name === 'string' && typeof n.ordinal === 'number' ? (n as EnumConstant) : undefined;
}

/** The primitive types a cast or instanceof can name, lowercase. Id is a String at runtime (docs/explanation/design/data.md). */
export const PRIMITIVES: Record<string, true> = { integer: true, long: true, decimal: true, double: true, string: true, boolean: true, id: true };

/** Primitive types a value of each kind is an instance of (cases ops/014, 025, 026). */
export const PRIMITIVE_CONFORMS: Record<Exclude<Value, null>['t'], string[]> = {
  Integer: ['integer', 'long', 'decimal', 'double'],
  Long: ['long', 'decimal', 'double'],
  Decimal: ['decimal', 'double'],
  Double: ['double', 'decimal'],
  String: ['string'],
  Boolean: ['boolean'],
  Ref: [],
};

export function sameType(a: ApexType | undefined, b: ApexType | undefined): boolean {
  if (!a || !b) return a === b;
  return a.name.toLowerCase() === b.name.toLowerCase() && a.args.length === b.args.length && a.args.every((x, i) => sameType(x, b.args[i]));
}

/** As TypeException messages print types: `Map<String,Integer>` (case ops/011). */
export function formatTypeTight(t: ApexType): string {
  return t.args.length ? `${t.name}<${t.args.map(formatTypeTight).join(',')}>` : t.name;
}

export function toLoc(loc: SourceLoc): A.Loc {
  return { file: loc.file, line: loc.line, col: loc.col };
}

/** Java's String.hashCode. */
export function stringHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

export function anyType(loc: A.Loc): A.TypeRef {
  return { name: 'Object', args: [], loc };
}

export function typeOf(v: Value): string {
  return v === null ? 'null' : typeNameOf(v);
}

export function literal(e: A.Literal): Value {
  switch (e.type) {
    case 'Integer':
      return integer(Number(e.value));
    case 'Long':
      return long(BigInt(e.value as string));
    case 'Decimal':
      return decimal(Decimal.parse(e.value as string));
    case 'Double':
      return double(Number(e.value));
    case 'String':
      return string(e.value as string);
    case 'Boolean':
      return boolean(e.value as boolean);
    case 'Null':
      return null;
  }
}

/** A type as written in a method signature: "List<String>". */
export function typeRefText(t: A.TypeRef): string {
  return t.args.length ? `${t.name}<${t.args.map(typeRefText).join(',')}>` : t.name;
}
