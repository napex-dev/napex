// Interpreter: the NativeContext given to native classes, and running triggers.

import type { Run } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { NotImplementedError, nullPointer, ref, unreadSettings, type ApexException, type ApexObject, type Census, type FeatureParameter, type RenderedEmail, type RunnableTrigger, type ApexType, type FlowRunnerPort, type InvocableAction, type JsonValue, type NativeContext, type OrgSettings, type Query, type SObjectDescribe, type SObjectLookup, type SourceLoc, type StackFrame, type TriggerEvent, type TriggerFailure, type Value, enumConstant } from '@napex/apex-model';
import { itemsOf, mapEntriesOf } from '@napex/apex-values';
import type { ProgramPort } from '@napex/apex-model/host';
import { allClasses, buildClass, groupMethods, namespaceOf } from '@napex/apex-type-checker';
import { endsTriggerAsDmlError } from '../run/catchable.ts';
import { exceptionObject, testFailure } from '../run/exceptions.ts';
import { dynamicQuery, nameAt, queryOf } from '../database/soql.ts';
import { searchText } from '../database/sosl.ts';
import { equals, equalsMethod, stringify, hashCode, systemEquals, systemHashCode } from '../operators/value-semantics.ts';
import { lookupClass, madeFromSource, nativeClassOfObject, sobjectType } from '../program/classes.ts';
import { findTypeByName, isInstanceOfType } from '../types/typing.ts';
import { blankUser, newUser } from '../calls/construct.ts';
import { ready, enumValues } from '../calls/members.ts';
import { newNative } from '../calls/native-objects.ts';
import { copy, userFields, userMethods } from '../calls/objects.ts';
import { callMethod } from '../calls/calls.ts';
import { nested } from '../calls/frames.ts';
import { createStub } from '../calls/stubs.ts';
import { newWithoutArguments } from '../calls/new-instance.ts';
import { subtype } from '../types/subtyping.ts';
import { invocableOf } from '../calls/invocable.ts';
import { adoptValue } from '../run/adopt.ts';
import { constructionOf } from '../calls/construction.ts';
import { takes } from '../program/accepts.ts';

function triggerOn(rt: Run, t: A.TriggerDecl, sobject: string): boolean {
  const name = sobjectType(rt.program, t.sobject)?.name ?? t.sobject;
  return name.toLowerCase() === sobject.toLowerCase();
}

function messageOf(rt: Run, err: ApexException, loc: SourceLoc): string | null {
  const message = callMethod(rt, { t: 'Ref', v: exceptionObject(rt, err) }, 'getMessage', [], loc);
  return message?.t === 'String' ? message.v : null;
}

function runTrigger(rt: Run, t: Run['program']['triggers'][number]): TriggerFailure | null {
  const unit = rt.unitOf(new Map(t.unit.classes.flatMap((d) => allClasses(buildClass(d)))), groupMethods(t.unit.methods), t.apiVersion ?? undefined);
  return rt.inUnit(unit, t.loc, (): TriggerFailure | null => {
    try {
      nested(rt, () => (rt.host.script(rt, t.unit), null), `Trigger.${t.name}`);
      return null;
    } catch (err) {
      if (!endsTriggerAsDmlError(err)) throw err;
      const retry = err.type === 'eventbus.RetryableException' ? { retry: { message: messageOf(rt, err, t.loc) } } : {};
      return { trigger: t.name, ...testFailure(rt, err), ...(err.triggerChain && { chain: err.triggerChain }), ...retry };
    }
  });
}

const typeOf = (type: string | ApexType): ApexType => (typeof type === 'string' ? { name: type, args: [] } : type);

export class CallContext implements NativeContext, ProgramPort {
  readonly program: ProgramPort = this;
  private readonly rt: Run;
  readonly loc: SourceLoc;
  private readonly stack: StackFrame[] | undefined;
  private readonly caller: Run['callerFrame'];
  constructor(rt: Run, loc: SourceLoc, stack: StackFrame[] | undefined) {
    this.rt = rt;
    this.loc = loc;
    this.stack = stack;
    this.caller = rt.callerFrame;
  }
  get tracing(): boolean {
    return this.rt.tracing;
  }
  get census(): Census | undefined {
    return this.rt.census;
  }
  checkStop(): void {
    this.rt.checkStop(this.loc);
  }
  debug(level: string, message: string): void {
    this.rt.debug(this.loc.line, level, message);
  }
  equals(a: Value, b: Value): boolean {
    return equals(this.rt, a, b);
  }
  equalsMethod(a: Value, b: Value): boolean | undefined {
    return equalsMethod(this.rt, a, b);
  }
  systemEquals(a: Value, b: Value): boolean {
    return systemEquals(this.rt, a, b);
  }
  toString(v: Value): string {
    return stringify(this.rt, v);
  }
  call(self: Value, method: string, args: Value[]): Value {
    if (self === null) throw nullPointer();
    return callMethod(this.rt, self, method, args, this.loc);
  }
  items(collection: Value): readonly Value[] | undefined {
    return itemsOf(collection);
  }
  entries(map: Value): [Value, Value][] | undefined {
    return mapEntriesOf(map);
  }
  listOf(element: string | ApexType, items: readonly Value[]): Value {
    const list = this.construct({ name: 'List', args: [typeOf(element)] }, []);
    for (const item of items) this.call(list, 'add', [item]);
    return list;
  }
  mapOf(key: string | ApexType, value: string | ApexType, entries: readonly (readonly [Value, Value])[]): Value {
    const map = this.construct({ name: 'Map', args: [typeOf(key), typeOf(value)] }, []);
    for (const [k, v] of entries) this.call(map, 'put', [k, v]);
    return map;
  }
  jsonOf(object: ApexObject, suppressNulls: boolean): JsonValue | undefined {
    const native = nativeClassOfObject(this.rt.program, object);
    return this.rt.program.natives.lineage(native).find((c) => c.json)?.json!(this, object, suppressNulls);
  }
  qualifiedTypeName(object: ApexObject): string {
    const { name } = object.type;
    const own = name.includes('.') || madeFromSource(object);
    const namespace = own ? undefined : nativeClassOfObject(this.rt.program, object)?.namespace;
    return namespace ? `${namespace}.${name}` : name;
  }
  hashCode(v: Value): number {
    return hashCode(this.rt, v);
  }
  systemHashCode(v: Value): number {
    return systemHashCode(this.rt, v);
  }
  newObject(type: ApexType, native: unknown): Value {
    return ref({ type, fields: new Map(), native });
  }
  heapSize(): number | undefined {
    return this.rt.heap?.read();
  }
  allocate(bytes: number): void {
    this.rt.allocate(bytes);
  }
  callStack(): StackFrame[] {
    return this.stack ?? this.rt.callStack();
  }
  callerNamespace(): string | undefined {
    return namespaceOf(this.rt.currentClass());
  }
  namespaceRequired(name: string): boolean {
    return this.rt.program.natives.namespaceRequired(name);
  }
  findType(name: string, opts?: { byName: true }): ApexType | null {
    return findTypeByName(this.rt.program, name, opts?.byName);
  }
  isAssignable(to: ApexType, from: ApexType): boolean {
    return subtype(this.rt.program, from, to, this.loc);
  }
  construct(type: ApexType, args: Value[]): Value {
    const { rt, loc } = this;
    const user = type.args.length ? undefined : lookupClass(rt.program, type.name, undefined);
    return user ? newUser(rt, ready(rt, user), args, loc) : newNative(rt, type, args, loc);
  }
  newInstance(type: ApexType): Value {
    return newWithoutArguments(this.rt, type, this.loc);
  }
  runState<T>(key: object, init: () => T, carry?: (state: T, next: NativeContext) => T): T {
    return this.rt.state(key, init, carry);
  }
  classState<T>(key: object, init: () => T): T {
    return this.rt.classState(key, init);
  }
  sobject(name: string, opts?: SObjectLookup): SObjectDescribe | undefined {
    return sobjectType(this.rt.program, name, opts);
  }
  hasPage(name: string): boolean {
    return this.rt.program.pages?.has(name.toLowerCase()) ?? false;
  }
  customLabel(name: string): string | undefined {
    if (!this.rt.program.labels) throw new NotImplementedError(`custom label '${name}' (the project has no labels source)`, this.loc, 'project-data');
    return this.rt.program.labels.get(name.toLowerCase());
  }
  labelTranslated(key: string): boolean {
    return this.rt.program.translatedLabels?.has(key) ?? false;
  }
  projectNamespace(): string | undefined {
    return this.rt.program.namespace;
  }
  featureParameters(): ReadonlyMap<string, FeatureParameter> {
    return this.rt.program.featureParameters ?? new Map();
  }
  sobjectNames(): readonly string[] {
    return this.rt.program.schema?.sobjectNames() ?? [];
  }
  sobjectByKeyPrefix(prefix: string): SObjectDescribe | undefined {
    return this.rt.program.schema?.sobjectByKeyPrefix(prefix);
  }
  customMetadata(type: string): ReturnType<ProgramPort['customMetadata']> {
    return this.rt.program.schema?.customMetadata(type) ?? [];
  }
  orgDomain(): string | undefined {
    return this.rt.program.schema?.orgDomain();
  }
  cachePartitions(): ReturnType<ProgramPort['cachePartitions']> {
    return this.rt.program.schema?.cachePartitions() ?? [];
  }
  standardLabels(language: string): ReturnType<ProgramPort['standardLabels']> {
    return this.rt.program.schema?.standardLabels(language);
  }
  orgSettings(): OrgSettings {
    return this.rt.program.schema?.orgSettings() ?? unreadSettings();
  }
  hidesFields(): boolean {
    return this.rt.program.schema?.hidesFields === true;
  }
  orgData(): ReturnType<ProgramPort['orgData']> {
    return this.rt.orgData;
  }
  orgHolds(id: string): boolean {
    return this.rt.existingIds.has(id.slice(0, 15));
  }
  runningTest(): boolean {
    return this.rt.test;
  }
  isolatedTest(): boolean {
    return this.rt.isolated;
  }
  callerApiVersion(): number | undefined {
    return this.rt.callerApiVersion();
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
  construction(type: ApexType): ReturnType<ProgramPort['construction']> {
    return constructionOf(this.rt, type);
  }
  everyCallerBefore(version: number): boolean {
    return this.rt.everyCallerBefore(version);
  }

  classSharing(): 'with' | 'without' {
    return this.rt.classSharing();
  }
  user(): ReturnType<NativeContext['user']> {
    return this.rt.user;
  }
  warn(message: string): void {
    this.rt.warn?.(message);
  }
  flowRunner(): FlowRunnerPort | undefined {
    return this.rt.program.flowRunner;
  }
  invocable(className: string): InvocableAction | undefined {
    return invocableOf(this.rt, className, this.loc);
  }
  leavesOut(...asked: Parameters<ProgramPort['leavesOut']>): boolean {
    return this.rt.leavesOut(...asked);
  }
  freshStatics(): void {
    this.rt.freshStatics();
  }
  onOwnStack(loc: SourceLoc, run: (ctx: NativeContext) => void): void {
    this.rt.onOwnStack(loc, () => run(this.rt.context(loc)));
  }
  copy(v: Value, cached?: boolean): Value {
    return copy(this.rt, v, cached);
  }
  instanceOf(v: Value, type: string): boolean {
    if (v === null) return false;
    const generic = type.includes('<') ? findTypeByName(this.rt.program, type) : null;
    return generic ? isInstanceOfType(this.rt.program, v, generic, this.loc) : takes(this.rt.program, type, v);
  }
  query(text: string, binds?: Map<string, Value> | null): Value {
    return dynamicQuery(this.rt, text, this.loc, binds ?? null, this.caller);
  }
  parseQuery(text: string, binds?: Map<string, Value> | null): Query {
    return queryOf(this.rt, text, this.loc, binds ?? null, this.caller);
  }
  renderEmailTemplate(templateId: string | null, whoId: string | null, whatId: string | null): RenderedEmail {
    const render = this.rt.program.natives.emailRenderer;
    if (!render) throw new NotImplementedError('rendering an email template', this.loc);
    return render(this, templateId, whoId, whatId);
  }
  sosl(text: string): ReturnType<NativeContext['sosl']> {
    return searchText(text, this.loc, (name) => nameAt(this.rt, name, this.caller));
  }
  enumName(obj: ApexObject): string | undefined {
    return enumConstant(obj)?.name;
  }
  userEnumValue(type: string, name: string): Value | undefined {
    const { rt } = this;
    const cls = lookupClass(rt.program, type, undefined);
    if (cls?.decl.typeKind !== 'enum') return undefined;
    const constant = enumValues(rt, cls).find((c) => enumConstant(c)!.name === name);
    return constant && ref(constant);
  }
  enumType(type: string): ReturnType<NativeContext['enumType']> {
    const { rt } = this;
    const cls = lookupClass(rt.program, type, undefined);
    if (cls) return cls.decl.typeKind === 'enum' ? { native: undefined, constants: enumValues(rt, cls).map(ref) } : undefined;
    const native = rt.program.natives.findClass(type);
    if (!native?.enumConstants) return undefined;
    return { native: native.name.includes('.') ? native.name : `${native.namespace}.${native.name}`, constants: native.enumConstants.map(ref) };
  }
  enumValue(type: string, name: string): Value {
    const constant = this.rt.program.natives.findClass(type)?.enumConstants?.find((c) => enumConstant(c)!.name === name);
    if (!constant) throw new Error(`no enum constant ${type}.${name}`);
    return ref(constant);
  }
  createStub(type: ApexType | null, provider: Value): Value {
    return createStub(this.rt, type, provider);
  }
  triggersOn(sobject: string, event?: TriggerEvent): RunnableTrigger[] {
    const { rt } = this;
    rt.program.later?.triggersOn(sobject);
    return rt.program.triggers.filter((t) => (!event || t.events.includes(event)) && triggerOn(rt, t, sobject)).map((t) => ({ name: t.name, run: () => runTrigger(rt, t) }));
  }
  stackTraceOf(err: ApexException): string {
    const trace = callMethod(this.rt, { t: 'Ref', v: exceptionObject(this.rt, err) }, 'getStackTraceString', [], this.loc);
    return trace?.t === 'String' ? trace.v : '';
  }
  userFields(obj: ApexObject): ReturnType<NativeContext['userFields']> {
    return userFields(this.rt, obj);
  }
  userMethods(obj: ApexObject, name: string): ReturnType<NativeContext['userMethods']> {
    return userMethods(this.rt, obj, name);
  }
  classIsGlobal(type: ApexType): boolean | undefined {
    const cls = type.args.length ? undefined : lookupClass(this.rt.program, type.name, undefined);
    return cls ? cls.decl.modifiers.some((x) => x.toLowerCase() === 'global') : undefined;
  }
  userClass(type: ApexType): { name: string; abstract: boolean } | undefined {
    const cls = type.args.length ? undefined : lookupClass(this.rt.program, type.name, undefined);
    if (!cls || cls.decl.typeKind === 'enum') return undefined;
    return { name: cls.name, abstract: cls.decl.typeKind === 'interface' || cls.decl.modifiers.includes('abstract') };
  }
  blankObject(type: ApexType): Value {
    const { rt } = this;
    const cls = type.args.length ? undefined : lookupClass(rt.program, type.name, undefined);
    if (!cls || cls.decl.typeKind !== 'class' || cls.decl.modifiers.includes('abstract')) return null;
    return ref(blankUser(rt, ready(rt, cls)));
  }
}
