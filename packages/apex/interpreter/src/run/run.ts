// The state of one run of Apex: where it is, its call stack, statics and debug log.

import type * as A from '@napex/apex-parser';
import { ApexException, NotImplementedError, DEFAULT_USER, type ApexObject, type Census, type Leavable, type SeedRecord, type UserSettings, type NativeContext, type SourceLoc, type StackFrame, type Value } from '@napex/apex-model';
import type { UserClass } from '@napex/apex-type-checker';
import { type Build, type CodeFrame, type Frame, Names } from '../program/scope.ts';
import type { Hits } from '../coverage/hits.ts';
import { ApexTimedOut, checkHostStop, Deadline } from './stop.ts';
import type { Converter } from '../types/convert.ts';
import { Program } from '../program/program.ts';
import { heapSize, HeapWalk, type SizeHook } from './heap-size.ts';
import { HeapMeter, type LimitMode } from './heap-meter.ts';
import { nativeClassOfObject } from '../program/classes.ts';

const MAX_STACK_DEPTH = 1000;
const ANONYMOUS_BASE_DEPTH = 2;

export type Completion = 0 | 1 | 2 | 3;
export const NORMAL = 0;
export const BREAK = 1;
export const CONTINUE = 2;
export const RETURN = 3;

export type Code = (rt: Run, f: Frame) => Value;

export type Test = (rt: Run, f: Frame) => boolean;

export type Exec = (rt: Run, f: Frame) => Completion;

export type Probe = (rt: Run) => void;

export interface Body {
  readonly run: Exec;
  readonly names: Names;
  readonly takes: readonly Converter[];
}

export interface Method extends Body {
  readonly future: boolean;
  readonly gives: Converter | undefined;
}

export interface Constructor extends Body {
  readonly chained?: { readonly call: A.CtorCallExpr; readonly b: Build; readonly args: (rt: Run, f: Frame) => Value[] };
  readonly enter?: Probe;
}

export type InitCode = { readonly init: Extract<A.Initializer, { kind: 'FieldInit' }>; readonly value: Code } | { readonly init: Extract<A.Initializer, { kind: 'InitBlock' }>; readonly run: Exec };

export interface Initializers {
  readonly names: Names;
  readonly list: readonly InitCode[];
}

export interface RunHost {
  method(rt: Run, m: A.MethodDecl, owned: boolean): Method;
  constructorBody(rt: Run, c: A.ConstructorDecl): Constructor;
  accessor(rt: Run, prop: A.PropertyDecl, accessor: A.Accessor): Body;
  initializers(rt: Run, decl: A.ClassDecl, isStatic: boolean): Initializers;
  script(rt: Run, unit: A.AnonymousUnit): void;
  context(rt: Run, loc: SourceLoc, stack?: StackFrame[]): NativeContext;
}

export interface RunSettings {
  readonly orgData?: readonly SeedRecord[];
  readonly existingIds?: ReadonlySet<string>;
  readonly user?: UserSettings;
  readonly test?: boolean;
  readonly isolated?: boolean;
  readonly liveIds?: Map<string, number>;
  readonly census?: Census;
  readonly hits?: Hits;
  readonly trace?: boolean;
  readonly heap?: LimitMode;
  readonly timeout?: number;
  readonly warn?: (message: string) => void;
  readonly classStates?: Map<object, unknown>;
  readonly leaveOut?: ReadonlySet<string>;
}

const tooDeep = () => new ApexException('System.LimitException', `Maximum stack depth reached: ${MAX_STACK_DEPTH + 1}`);

function startsOrCannotTell(starts: () => boolean): boolean {
  try {
    return starts();
  } catch (err) {
    if (err instanceof NotImplementedError) return true;
    throw err;
  }
}

export interface DebugLine {
  line: number;
  level: string;
  message: string;
}

export interface Unit {
  readonly program: Program;
  readonly methods: ReadonlyMap<string, readonly A.MethodDecl[]>;
  readonly apiVersion?: number;
}

interface CallFrame {
  readonly name: string | null;
  readonly callSite: SourceLoc;
  readonly owner: UserClass | undefined;
  readonly system?: true;
}

export interface RunState {
  readonly value: unknown;
  readonly carry: ((state: never, next: NativeContext) => unknown) | undefined;
}

export type CarriedStates = ReadonlyMap<object, RunState>;

export class Run {
  private location: SourceLoc = { file: '<anonymous>', line: 0, col: 0 };
  private nesting = ANONYMOUS_BASE_DEPTH;
  private baseDepth = ANONYMOUS_BASE_DEPTH;
  private frames: CallFrame[] = [];
  private readonly holding: Frame[] = [];
  private outermost = 1;
  private script: CodeFrame | undefined;
  private caller: CodeFrame | undefined;
  private unit: Unit;
  private inTrigger = false;
  private readonly staticStore = new Map<UserClass, Map<string, Value>>();
  private readonly enumStore = new Map<UserClass, ApexObject[]>();
  private readonly readied = new Set<UserClass>();
  private readonly identityHashes = new WeakMap<ApexObject, number>();
  private nextIdentityHash = 1;
  private readonly states = new Map<object, RunState>();
  private readonly classStates: Map<object, unknown>;
  private readonly log: DebugLine[] = [];
  private readonly raised = new WeakMap<ApexException, StackFrame[]>();
  readonly host: RunHost;
  private readonly loaded: Program;
  readonly orgData: readonly SeedRecord[];
  readonly existingIds: ReadonlySet<string>;
  readonly user: UserSettings;
  readonly test: boolean;
  readonly isolated: boolean;
  readonly liveIds: Map<string, number> | undefined;
  readonly census: Census | undefined;
  readonly hits: Hits | undefined;
  readonly tracing: boolean;
  readonly heap: HeapMeter | undefined;
  private readonly deadline: Deadline | undefined;
  readonly warn: ((message: string) => void) | undefined;
  private readonly leaveOut: ReadonlySet<string>;
  readonly leftOut = new Set<Leavable>();

  constructor(host: RunHost, program: Program, settings: RunSettings = {}) {
    this.host = host;
    this.loaded = program;
    this.unit = { program, methods: new Map() };
    this.orgData = settings.orgData ?? [];
    this.existingIds = settings.existingIds ?? new Set();
    this.user = settings.user ?? DEFAULT_USER;
    this.test = settings.test ?? false;
    this.isolated = settings.isolated ?? false;
    this.classStates = settings.classStates ?? new Map();
    this.liveIds = settings.liveIds;
    this.census = settings.census;
    this.hits = settings.hits;
    this.tracing = !!settings.trace;
    this.warn = settings.warn;
    this.leaveOut = settings.leaveOut ?? new Set();
    this.deadline = settings.timeout === undefined ? undefined : new Deadline(settings.timeout);
    const mode = settings.heap ?? 'warn';
    this.heap = mode === 'off' ? undefined : new HeapMeter(mode, () => this.reachable(), () => this.program.natives.heapLimit?.(this.context(this.location)) ?? Infinity);
  }

  sizeOf(v: Value): number {
    if (this.heap === undefined) return 0;
    const walk = new HeapWalk(this.sizeHooks());
    walk.hold(v);
    return walk.size();
  }

  private sizeHooks(): (obj: ApexObject) => SizeHook | undefined {
    const { natives } = this.program;
    const hooks = new Map<string, SizeHook | undefined>();
    return (obj) => {
      const { name } = obj.type;
      if (!hooks.has(name)) hooks.set(name, natives.lineage(nativeClassOfObject(this.program, obj)).find((c) => c.heapSize)?.heapSize);
      return hooks.get(name);
    };
  }

  private reachable() {
    return heapSize(this.sizeHooks(), { frames: this.holding, statics: this.staticStore.values() });
  }

  allocate(bytes: number): void {
    const tooLarge = this.heap?.allocate(bytes);
    if (tooLarge === undefined) return;
    this.raised.set(tooLarge, this.callStack().slice(1));
    throw tooLarge;
  }

  enter(f: Frame): void {
    this.holding.push(f);
  }

  leave(): void {
    if (this.holding.length === 1) this.heap?.settle();
    else if (this.holding.length === this.outermost) this.heap?.settleJob();
    this.holding.pop();
  }

  context(loc: SourceLoc, stack?: StackFrame[]): NativeContext {
    return this.host.context(this, loc, stack);
  }

  unitOf(classes: ReadonlyMap<string, UserClass>, methods: ReadonlyMap<string, readonly A.MethodDecl[]>, apiVersion?: number): Unit {
    return { program: this.loaded.withClasses(classes), methods, apiVersion };
  }

  get here(): SourceLoc {
    return this.location;
  }

  at(loc: SourceLoc): void {
    this.location = loc;
  }

  get program(): Program {
    return this.unit.program;
  }

  get scriptMethods(): ReadonlyMap<string, readonly A.MethodDecl[]> {
    return this.unit.methods;
  }

  get scriptFrame(): CodeFrame | undefined {
    return this.script;
  }

  declareScript(script: CodeFrame): void {
    this.script = script;
  }

  get callerFrame(): CodeFrame | undefined {
    return this.caller;
  }

  calledFrom(caller: CodeFrame): void {
    this.caller = caller;
  }

  descend(): void {
    if (this.nesting >= MAX_STACK_DEPTH) throw tooDeep();
    this.checkStop(this.location);
    this.nesting++;
  }

  checkStop(loc: SourceLoc): void {
    checkHostStop();
    if (this.deadline === undefined || !this.deadline.isPast()) return;
    this.location = loc;
    throw new ApexTimedOut(this.deadline.seconds, this.callStack());
  }

  ascend(): void {
    this.nesting--;
  }

  push(name: string, owner: UserClass | undefined): void {
    this.frames.push({ name, callSite: this.location, owner });
  }

  pop(): void {
    this.frames.pop();
  }

  throughPlatform<T>(run: () => T): T {
    this.frames.push({ name: null, callSite: this.location, owner: undefined, system: true });
    try {
      return run();
    } finally {
      this.frames.pop();
    }
  }

  currentClass(): UserClass | undefined {
    return this.frames.at(-1)?.owner;
  }

  callStack(): StackFrame[] {
    const out: StackFrame[] = [];
    let line = this.location.line;
    for (let i = this.frames.length - 1; i >= 0; i--) {
      const frame = this.frames[i]!;
      if (frame.system) {
        out.push({ name: null, line: 0, system: true });
        continue;
      }
      out.push({ name: frame.name, line });
      line = frame.callSite.line;
    }
    return out;
  }

  classSharing(): 'with' | 'without' {
    const { apiVersion } = this.unit;
    if (!this.currentClass() && apiVersion !== undefined && apiVersion < 67) return 'without';
    for (let i = this.frames.length - 1; i >= 0; i--) {
      const mods = this.frames[i]!.owner?.decl.modifiers;
      if (mods?.includes('withoutsharing')) return 'without';
      if (mods?.includes('withsharing')) return 'with';
    }
    return 'with';
  }

  callerApiVersion(): number | undefined {
    const owner = this.currentClass();
    return owner ? owner.apiVersion : this.unit.apiVersion;
  }

  everyCallerBefore(version: number): boolean {
    const older = (owner: UserClass | undefined) => ((owner ? owner.apiVersion : this.unit.apiVersion) ?? Infinity) < version;
    const all = older(this.currentClass()) && this.frames.every((frame) => frame.system || older(frame.owner));
    if (all && this.inTrigger) throw new NotImplementedError(`code before API version ${version} in a trigger, where the versions of its callers count`, this.location);
    return all;
  }

  anonymous(unit: Unit, run: () => void): void {
    this.unit = unit;
    this.frames.push({ name: 'AnonymousBlock', callSite: this.location, owner: undefined });
    try {
      run();
    } finally {
      this.frames.pop();
    }
  }

  inUnit<T>(unit: Unit, loc: SourceLoc, run: () => T): T {
    const [frames, outer, script, here] = [this.frames.splice(0), this.unit, this.script, this.location];
    const inTrigger = this.inTrigger;
    this.unit = unit;
    this.location = loc;
    this.inTrigger = true;
    try {
      return run();
    } finally {
      this.frames.push(...frames);
      [this.unit, this.script, this.location, this.inTrigger] = [outer, script, here, inTrigger];
    }
  }

  onOwnStack<T>(loc: SourceLoc, run: () => T): T {
    const [frames, depth, here, outermost] = [this.frames.splice(0), this.nesting, this.location, this.outermost];
    this.outermost = this.holding.length + 1;
    this.location = loc;
    this.nesting = ANONYMOUS_BASE_DEPTH;
    try {
      return this.heap ? this.heap.inJob(run) : run();
    } catch (err) {
      if (err instanceof ApexException && !err.object && !this.raised.has(err)) this.raised.set(err, this.callStack());
      throw err;
    } finally {
      this.frames.push(...frames);
      [this.nesting, this.location, this.outermost] = [depth, here, outermost];
    }
  }

  located(err: unknown, loc: SourceLoc): unknown {
    if ((err instanceof ApexException && err.loc === undefined) || (err instanceof NotImplementedError && !err.loc)) {
      err.loc = loc;
      if (err instanceof NotImplementedError) err.message = `${err.message} (${loc.file}:${loc.line}:${loc.col})`;
    }
    if (err instanceof ApexException && !err.object && !this.raised.has(err)) {
      this.raised.set(err, err.systemCode ? [{ name: null, line: 0, system: true }, ...this.callStack()] : this.callStack());
    }
    return err;
  }

  raisedStack(err: ApexException): StackFrame[] | undefined {
    return this.raised.get(err);
  }

  raisedNowhere(err: ApexException): void {
    this.raised.set(err, []);
  }

  staticsOf(cls: UserClass): Map<string, Value> | undefined {
    return this.staticStore.get(cls);
  }

  holdStatics(cls: UserClass, held: Map<string, Value>): void {
    this.staticStore.set(cls, held);
  }

  enumsOf(cls: UserClass): ApexObject[] | undefined {
    return this.enumStore.get(cls);
  }

  holdEnums(cls: UserClass, values: ApexObject[]): void {
    this.enumStore.set(cls, values);
  }

  isReady(cls: UserClass): boolean {
    return this.readied.has(cls);
  }

  markReady(cls: UserClass): void {
    this.readied.add(cls);
  }

  identityHash(obj: ApexObject): number {
    let h = this.identityHashes.get(obj);
    if (h === undefined) this.identityHashes.set(obj, (h = this.nextIdentityHash++));
    return h;
  }

  state<T>(key: object, init: () => T, carry: ((state: T, next: NativeContext) => T) | undefined): T {
    let held = this.states.get(key);
    if (!held) {
      const value = init();
      held = this.states.get(key);
      if (!held) this.states.set(key, (held = { value, carry }));
    }
    return held.value as T;
  }

  classState<T>(key: object, init: () => T): T {
    if (!this.classStates.has(key)) this.classStates.set(key, init());
    return this.classStates.get(key) as T;
  }

  carriedStates(): CarriedStates {
    return new Map([...this.states].filter(([, s]) => s.carry));
  }

  seed(states: CarriedStates, next: () => NativeContext): void {
    for (const [key, s] of states) this.states.set(key, { value: s.carry!(s.value as never, next()), carry: s.carry });
  }

  leavesOut(what: Leavable, starts: () => boolean): boolean {
    if (!this.leaveOut.has(what.toLowerCase()) || !startsOrCannotTell(starts)) return false;
    this.leftOut.add(what);
    if (!this.test) this.warn?.(`${what} was left out, and this run would have started it`);
    return true;
  }

  get debugLog(): readonly DebugLine[] {
    return this.log;
  }

  debug(line: number, level: string, message: string): void {
    this.log.push({ line, level, message: message.replace(/\p{Surrogate}/gu, '?') });
  }

  keepingLog(run: () => void): void {
    const logged = this.log.splice(0);
    run();
    this.log.length = 0;
    this.log.push(...logged);
  }

  freshStatics(): void {
    this.staticStore.clear();
    this.readied.clear();
  }

  beginTransaction(loc: SourceLoc): void {
    this.freshStatics();
    this.states.clear();
    this.log.length = 0;
    this.frames.length = 0;
    this.holding.length = 0;
    this.outermost = 1;
    this.heap?.restart();
    this.nesting = this.baseDepth;
    this.location = loc;
  }
}
