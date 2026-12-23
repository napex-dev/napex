// Interpreter: the NativeContext given to plugins, and running triggers.

import type * as A from '@napex/parser';
import {
  NotImplementedError,
  nullPointer,
  ref,
  unreadSettings,
  type ApexException,
  type ApexObject,
  type Census,
  type FeatureParameter,
  type RenderedEmail,
  type ApexType,
  type AsyncKind,
  type FlowRunnerPort,
  type InvocableAction,
  type NativeContext,
  type OrgSettings,
  type SObjectDescribe,
  type SourceLoc,
  type StackFrame,
  type TriggerEvent,
  type TriggerFailure,
  type Value,
} from '@napex/plugin-api';
import { allClasses, buildClass, groupMethods, namespaceOf } from '@napex/types';
import { endsTriggerAsDmlError, Interpreter, enumConstant, toLoc } from '../interpreter.ts';
import { runScript } from './bodies.ts';
import { exceptionObject } from './exceptions.ts';
import { dynamicQuery } from './soql.ts';
import { searchText } from './sosl.ts';
import { equals, stringify, hashCode } from './operators.ts';
import { declaredTypeOf, type Calling } from './static-types.ts';
import { lookupClass, findTypeByName, sobjectType } from './typing.ts';
import { blankUser, newUser } from './construct.ts';
import { ready, newNative, copy, userFields, enumValues } from './objects.ts';
import { callMethod, nested, callStack } from './calls.ts';
import { createStub } from './stubs.ts';
import { newWithoutArguments } from './new-instance.ts';
import { assignableType } from './subtyping.ts';
import { invocableOf } from './invocable.ts';
import { adoptValue } from './adopt.ts';
import { constructionOf } from './construction.ts';

/** Whether a trigger is on the SObject: its name as the mirror spells it, or as written without a mirror. */
export function triggerOn(rt: Interpreter, t: A.TriggerDecl, sobject: string): boolean {
  const name = sobjectType(rt, t.sobject)?.name ?? t.sobject;
  return name.toLowerCase() === sobject.toLowerCase();
}

/**
 * Runs the triggers on an SObject for an event, in load order. Each runs on
 * a call stack of its own: the org's stack trace of a trigger's exception
 * starts at the trigger (case triggers/009). Its uncaught exception is
 * returned for the DML to report; LimitException and AssertException are
 * not caught, as nothing catches them.
 */
export function runTriggers(rt: Interpreter, sobject: string, event: TriggerEvent, only?: string): TriggerFailure | null {
  for (const t of rt.triggers) {
    if (!t.events.includes(event) || !triggerOn(rt, t, sobject)) continue;
    if (only !== undefined && t.name !== only) continue;
    const saved = { frames: rt.frames.splice(0), methods: rt.scriptMethods, script: rt.script, world: rt.world, here: rt.here, version: rt.triggerVersion };
    rt.triggerVersion = t.apiVersion ?? undefined;
    rt.scriptMethods = groupMethods(t.unit.methods);
    rt.world = rt.base.withScript(new Map(t.unit.classes.flatMap((d) => allClasses(buildClass(d)))));
    rt.here = t.loc;
    try {
      nested(rt, () => (runScript(rt, t.unit), null), `Trigger.${t.name}`);
    } catch (err) {
      if (!endsTriggerAsDmlError(err)) throw err;
      return { trigger: t.name, ...rt.testFailure(err), ...((err as ApexException).triggerChain && { chain: (err as ApexException).triggerChain }) };
    } finally {
      rt.frames.push(...saved.frames);
      [rt.scriptMethods, rt.script, rt.world, rt.here] = [saved.methods, saved.script, saved.world, saved.here];
      rt.triggerVersion = saved.version;
    }
  }
  return null;
}

/**
 * The NativeContext of one native call. Its methods live on the prototype: a context is made
 * for every native call, so making one costs four fields, not a closure per method.
 */
class CallContext implements NativeContext {
  private readonly rt: Interpreter;
  readonly loc: SourceLoc;
  private readonly stack: StackFrame[] | undefined;
  private readonly caller: Interpreter['callerFrame'];
  private readonly calling: Calling | undefined;
  constructor(rt: Interpreter, loc: SourceLoc, stack: StackFrame[] | undefined, calling: Calling | undefined) {
    this.rt = rt;
    this.loc = loc;
    this.stack = stack;
    this.caller = rt.callerFrame;
    this.calling = calling;
  }
  get census(): Census | undefined {
    return this.rt.census;
  }
  debug(level: string, message: string): void {
    this.rt.debugLog.push({ line: this.loc.line, level, message });
  }
  equals(a: Value, b: Value): boolean {
    return equals(this.rt, a, b);
  }
  toString(v: Value): string {
    return stringify(this.rt, v);
  }
  declaredType(_args: Value[], i: number): string | undefined {
    const { calling } = this;
    return calling && declaredTypeOf(this.rt, calling.site.exprs[i]!, calling.owner, calling.site.b);
  }
  call(self: Value, method: string, args: Value[]): Value {
    if (self === null) throw nullPointer();
    return callMethod(this.rt, self, method, args, this.loc);
  }
  hashCode(v: Value): number {
    return hashCode(this.rt, v);
  }
  newObject(type: ApexType, native: unknown): Value {
    return ref({ type, fields: new Map(), native });
  }
  callStack(): StackFrame[] {
    return this.stack ?? callStack(this.rt);
  }
  callerNamespace(): string | undefined {
    return namespaceOf(this.rt.frames.at(-1)?.owner);
  }
  findType(name: string): ApexType | null {
    return findTypeByName(this.rt, name);
  }
  isAssignable(to: ApexType, from: ApexType): boolean {
    return assignableType(this.rt, to, from, toLoc(this.loc));
  }
  construct(type: ApexType, args: Value[]): Value {
    const { rt, loc } = this;
    const user = type.args.length ? undefined : lookupClass(rt, type.name, undefined);
    return user ? newUser(rt, ready(rt, user), args, toLoc(loc)) : newNative(rt, type, args, toLoc(loc));
  }
  newInstance(type: ApexType): Value {
    return newWithoutArguments(this.rt, type, toLoc(this.loc));
  }
  runState<T>(key: object, init: () => T, carry?: (state: T) => T): T {
    const states = this.rt.runStates;
    let held = states.get(key);
    if (!held) {
      // Set after init returns: an init that itself asks for a state must not be overwritten.
      const value = init();
      held = states.get(key);
      if (!held) states.set(key, (held = { value, carry }));
    }
    return held.value as T;
  }
  sobject(name: string, opts?: { describing?: true }): SObjectDescribe | undefined {
    return sobjectType(this.rt, name, opts);
  }
  hasPage(name: string): boolean {
    return this.rt.pages?.has(name.toLowerCase()) ?? false;
  }
  customLabel(name: string): string | undefined {
    if (!this.rt.labels) throw new NotImplementedError(`custom label '${name}' (the project has no labels source)`, this.loc);
    return this.rt.labels.get(name.toLowerCase());
  }
  featureParameters(): ReadonlyMap<string, FeatureParameter> {
    return this.rt.featureParameters ?? new Map();
  }
  sobjectNames(): readonly string[] {
    return this.rt.schema?.sobjectNames() ?? [];
  }
  sobjectByKeyPrefix(prefix: string): SObjectDescribe | undefined {
    return this.rt.schema?.sobjectByKeyPrefix(prefix);
  }
  customMetadata(type: string): ReturnType<NativeContext['customMetadata']> {
    return this.rt.schema?.customMetadata(type) ?? [];
  }
  orgDomain(): string | undefined {
    return this.rt.schema?.orgDomain();
  }
  cachePartitions(): ReturnType<NativeContext['cachePartitions']> {
    return this.rt.schema?.cachePartitions() ?? [];
  }
  orgSettings(): OrgSettings {
    return this.rt.schema?.orgSettings() ?? unreadSettings();
  }
  hidesFields(): boolean {
    return this.rt.schema?.hidesFields === true;
  }
  orgData(): ReturnType<NativeContext['orgData']> {
    return this.rt.orgData;
  }
  orgHolds(id: string): boolean {
    return this.rt.existingIds.has(id.slice(0, 15));
  }
  runningTest(): boolean {
    return this.rt.test;
  }
  callerApiVersion(): number | undefined {
    const owner = this.rt.frames.at(-1)?.owner;
    return owner ? owner.apiVersion : this.rt.triggerVersion;
  }
  runningLive(): boolean {
    return this.rt.liveIds !== undefined;
  }
  idCounters(): Map<string, number> | undefined {
    return this.rt.liveIds;
  }
  adopt(v: Value, types?: Set<string>): Value {
    return adoptValue(this.rt, v, types);
  }
  construction(type: ApexType): ReturnType<NonNullable<NativeContext['construction']>> {
    return constructionOf(this.rt, type);
  }
  classSharing(): 'with' | 'without' {
    // The nearest class on the call stack that declares its sharing decides; `inherited sharing`, no keyword and the script take the caller's, and the entry point is with sharing (cases tests/Tst_Sharing).
    const { frames, triggerVersion } = this.rt;
    // A trigger below API 67 reads without sharing in its own statements; a class it calls goes by itself (case tests/Tst_NpspApiVersionTrigger).
    if (!frames.at(-1)?.owner && triggerVersion !== undefined && triggerVersion !== null && triggerVersion < 67) return 'without';
    for (let i = frames.length - 1; i >= 0; i--) {
      const mods = frames[i]!.owner?.decl.modifiers;
      if (mods?.includes('withoutsharing')) return 'without';
      if (mods?.includes('withsharing')) return 'with';
    }
    return 'with';
  }
  user(): ReturnType<NativeContext['user']> {
    return this.rt.user;
  }
  warn(message: string): void {
    this.rt.warn?.(message);
  }
  flowRunner(): FlowRunnerPort | undefined {
    return this.rt.flowRunner;
  }
  invocable(className: string): InvocableAction | undefined {
    return invocableOf(this.rt, className, this.loc);
  }
  enqueue(kind: AsyncKind, run: (ctx: NativeContext) => void, name?: string, failed?: (ctx: NativeContext) => void): void {
    const { rt, loc } = this;
    rt.jobs.push({ kind, run, loc, seq: rt.jobSeq++, name, failed });
  }
  jobMark(): number {
    return this.rt.jobSeq;
  }
  queuedJobsSince(mark: number): AsyncKind[] {
    return this.rt.jobs.filter((j) => j.seq >= mark).map((j) => j.kind);
  }
  dropJobsSince(mark: number, only?: AsyncKind): void {
    const { rt } = this;
    for (let i = rt.jobs.length - 1; i >= 0; i--) if (rt.jobs[i]!.seq >= mark && (!only || rt.jobs[i]!.kind === only)) rt.jobs.splice(i, 1);
  }
  runQueuedJobs(): void {
    this.rt.runQueuedJobs();
  }
  asyncKind(): AsyncKind | null {
    return this.rt.asyncKind;
  }
  copy(v: Value): Value {
    return copy(this.rt, v);
  }
  instanceOf(v: Value, type: string): boolean {
    return v !== null && this.rt.accepts(type, v);
  }
  query(text: string, binds?: Map<string, Value> | null): Value {
    return dynamicQuery(this.rt, text, this.loc, binds ?? null, this.caller);
  }
  renderEmailTemplate(templateId: string | null, whoId: string | null, whatId: string | null): RenderedEmail {
    const render = this.rt.natives.emailRenderer;
    if (!render) throw new NotImplementedError('rendering an email template', this.loc);
    return render(this, templateId, whoId, whatId);
  }
  sosl(text: string): ReturnType<NativeContext['sosl']> {
    return searchText(text, this.loc);
  }
  enumName(obj: ApexObject): string | undefined {
    return enumConstant(obj)?.name;
  }
  userEnumValue(type: string, name: string): Value | undefined {
    const { rt } = this;
    const cls = lookupClass(rt, type, undefined);
    if (cls?.decl.typeKind !== 'enum') return undefined;
    const constant = enumValues(rt, cls).find((c) => enumConstant(c)!.name === name);
    return constant && ref(constant);
  }
  enumValue(type: string, name: string): Value {
    const constant = this.rt.natives.findClass(type)?.enumConstants?.find((c) => enumConstant(c)!.name === name);
    if (!constant) throw new Error(`no enum constant ${type}.${name}`);
    return ref(constant);
  }
  createStub(type: ApexType | null, provider: Value): Value {
    return createStub(this.rt, type, provider);
  }
  hasTriggers(sobject: string, event?: TriggerEvent): boolean {
    const { rt } = this;
    return rt.triggers.some((t) => triggerOn(rt, t, sobject) && (!event || t.events.includes(event)));
  }
  triggerNames(sobject: string, event?: TriggerEvent): string[] {
    const { rt } = this;
    return rt.triggers.filter((t) => triggerOn(rt, t, sobject) && (!event || t.events.includes(event))).map((t) => t.name);
  }
  runTriggers(sobject: string, event: TriggerEvent, only?: string): TriggerFailure | null {
    return runTriggers(this.rt, sobject, event, only);
  }
  stackTraceOf(err: ApexException): string {
    const trace = callMethod(this.rt, { t: 'Ref', v: exceptionObject(this.rt, err) }, 'getStackTraceString', [], this.loc);
    return trace?.t === 'String' ? trace.v : '';
  }
  userFields(obj: ApexObject): ReturnType<NativeContext['userFields']> {
    return userFields(this.rt, obj);
  }
  classIsGlobal(type: ApexType): boolean | undefined {
    const cls = type.args.length ? undefined : lookupClass(this.rt, type.name, undefined);
    return cls ? cls.decl.modifiers.some((x) => x.toLowerCase() === 'global') : undefined;
  }
  blankObject(type: ApexType): Value {
    const { rt } = this;
    const cls = type.args.length ? undefined : lookupClass(rt, type.name, undefined);
    if (!cls || cls.decl.typeKind !== 'class' || cls.decl.modifiers.includes('abstract')) return null;
    return ref(blankUser(rt, ready(rt, cls)));
  }
}

export function nativeContext(rt: Interpreter, loc: SourceLoc, stack?: StackFrame[]): NativeContext {
  return new CallContext(rt, loc, stack, undefined);
}

/** The context of a static native call in the source, which can ask for its arguments' declared types. */
export function staticContext(rt: Interpreter, loc: SourceLoc, calling: Calling): NativeContext {
  return new CallContext(rt, loc, undefined, calling);
}
