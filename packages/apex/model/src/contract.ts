// The contract of native classes: each is registered on the Registry and asks the running program through NativeContext.
import type { ApexException, SourceLoc, TriggerChain } from './errors.ts';
import type { ApexObject, ApexType, Value } from './values.ts';
import type { LaterChildren } from './later-children.ts';
import type { SObjectDescribe, SObjectLookup } from './sobject-schema.ts';
import type { Query } from './query.ts';
import type { SoslSearch } from './sosl.ts';
import type { OrgSettings } from './org-settings.ts';
import type { EventFlowRun, FlowInvocation, InterviewState, RecordFlowFailure, RecordFlowRun, UnbuiltFlowStart } from './flows.ts';

export interface NativeClasses {
  name: string;
  register(registry: Registry): void;
}

export interface Registry {
  defineClass(name: string, def: NativeClassDef): void;
  defineQueryEngine(engine: (ctx: NativeContext, query: Query) => Value): void;
  defineQueryLoop(loop: QueryLoop): void;
  defineSearchEngine(engine: (ctx: NativeContext, search: SoslSearch) => Value): void;
  defineStatementHooks(hooks: StatementHooks): void;
  defineHeapLimit(limit: (ctx: NativeContext) => number): void;
  defineEmailRenderer(renderer: (ctx: NativeContext, templateId: string | null, whoId: string | null, whatId: string | null) => RenderedEmail): void;
}

export type QueryLoop = (ctx: NativeContext, rows: Value, over: LoopedRows, variable: ApexType) => LoopBatches | undefined;

export interface LoopedRows {
  source: 'query' | 'children';
  dynamic: boolean;
  later?: LaterChildren;
}

export type LoopBatches = Iterable<Value>;

export type LoggedEmail = {
  addresses: string[];
  recipientId: string | null;
  relatedId: string | null;
  orgWideAddress?: string;
  cc?: string;
  bcc?: string;
} & ({ subject: string; body: string; richText?: { lineBreaks: boolean }; templateId?: undefined } | { templateId: string });

export interface LogRefusal {
  code?: string;
  text: string;
  hidesCode?: true;
}

export interface RenderedEmail {
  subject: string | null;
  plainTextBody: string | null;
  htmlBody: string | null;
}

export interface StatementHooks {
  runAs<T>(ctx: NativeContext, userId: () => string | null, body: () => T): T;
  inAccessMode<T>(ctx: NativeContext, mode: 'system' | 'user', body: () => T): T;
}

export interface JobRunnerPort {
  future(ctx: NativeContext, call: FutureCall): void;
  ended(ctx: NativeContext, run: RunKind): QueuedWork[];
}

export type RunKind = 'test' | 'live';

export interface FutureCall {
  className: string;
  method: string;
  params: string;
  args: Value[];
  callout: boolean;
  run(args: Value[]): void;
}

export interface QueuedWork {
  name: string;
  loc: SourceLoc;
  run(ctx: NativeContext): void;
  failed?(ctx: NativeContext, error: string | undefined): void;
}

export interface FlowRunnerPort {
  readonly names: ReadonlySet<string>;
  interviewTypes(): NativeClasses;
  invokeFlow(ctx: NativeContext, name: string, inputs: Value): FlowInvocation | undefined;
  newInterview(ctx: NativeContext, name: string, inputs: Value, namespace?: string): InterviewState | undefined;
  startInterview(ctx: NativeContext, interview: InterviewState): void;
  runRecordFlows(ctx: NativeContext, run: RecordFlowRun): RecordFlowFailure[];
  runEventFlow(ctx: NativeContext, run: EventFlowRun): number[];
  unbuiltFlowActs(ctx: NativeContext, start: UnbuiltFlowStart): boolean;
}

export interface NativeClassDef {
  namespace?: string;
  written?(ctx: NativeContext, self: ApexObject, field: string, value: Value): Value;
  typeParams?: string[];
  aliases?: string[];
  statics?: Record<string, NativeMethod | NativeMethod[]>;
  instance?: Record<string, NativeInstanceMethod | NativeInstanceMethod[]>;
  constructors?: NativeConstructor[];
  exactConstructors?: boolean;
  hiddenConstructors?: readonly (readonly string[])[];
  notConstructible?: true;
  abstractClass?: true;
  takesNullLiteral?: true;
  superclass?: string;
  interfaces?: string[];
  json?(ctx: NativeContext, self: ApexObject, suppressNulls: boolean): JsonValue;
  extensible?: boolean;
  raised?(ctx: NativeContext, self: ApexObject, error: ApexException): void;
  copy?(ctx: NativeContext, self: ApexObject, copy: (v: Value) => Value): unknown;
  heapSize?(self: ApexObject, held: (v: Value) => void): number;
  notSerializable?: 'unrecorded' | { inSetsAndMaps?: true };
  namespaceRequired?: true;
  fields?: Record<string, string>;
  namedArgument?(ctx: NativeContext, self: ApexObject, name: string, value: Value): boolean;
  writeOnlyFields?: string[];
  unreadableFields?: string[];
  removedStatics?: Record<string, number>;
  absentStatics?: string[];
  documentedMethods?: string[];
  getters?: Record<string, { type: string; get(self: ApexObject, ctx: NativeContext): Value }>;
  noInequality?: true;
  noClone?: true;
  readOnlyFields?: string[];
  properties?: Record<string, NativeProperty>;
  staticLookup?(ctx: NativeContext, name: string): { type: string; value: Value } | undefined;
  memberLookup?(ctx: NativeContext, self: ApexObject, name: string): { type: string; value: Value } | undefined;
  enumValues?: string[];
  nullNamesNoConstant?: true;
}

export interface NativeProperty {
  type: string;
  final?: true;
  get(ctx: NativeContext): Value;
  set?(ctx: NativeContext, value: Value): void;
}

export interface StackFrame {
  name: string | null;
  line: number;
  system?: true;
}

export const stackText = (frames: readonly StackFrame[]): string => frames.map((f) => (f.system ? '(System Code)' : `${f.name}: line ${f.line}, column 1`)).join('\n');

export type TriggerEvent = `${'before' | 'after'} ${'insert' | 'update' | 'delete' | 'undelete'}`;

export interface TriggerFailure {
  trigger: string;
  message: string;
  stackTrace: string;
  chain?: TriggerChain;
  retry?: { message: string | null };
}

export interface RunnableTrigger {
  readonly name: string;
  run(): TriggerFailure | null;
}

export type AsyncKind = 'future' | 'queueable' | 'batch' | 'scheduled';

export interface NativeSignature {
  params: string[];
  returns: string;
  answersString?: true;
  removed?: number;
}

export interface NativeMethod extends NativeSignature {
  impl(ctx: NativeContext, args: Value[]): Value | void;
}

export interface NativeInstanceMethod extends NativeSignature {
  takesTextAsWritten?: true;
  impl(ctx: NativeContext, self: Value, args: Value[]): Value | void;
}

export interface NativeConstructor {
  params: string[];
  impl(ctx: NativeContext, self: ApexObject, args: Value[]): void;
}

export interface NativeContext extends ApexValues, ApexObjects, ApexTypes, CallSite, ProjectFacts, OrgQuestions, Heap {}

export interface Heap {
  heapSize(): number | undefined;
  allocate(bytes: number): void;
}

export interface ApexValues {
  equals(a: Value, b: Value): boolean;
  equalsMethod(a: Value, b: Value): boolean | undefined;
  systemEquals(a: Value, b: Value): boolean;
  hashCode(v: Value): number;
  systemHashCode(v: Value): number;
  toString(v: Value): string;
  instanceOf(v: Value, type: string): boolean;
  call(self: Value, method: string, args: Value[]): Value;
  items(collection: Value): readonly Value[] | undefined;
  entries(map: Value): [Value, Value][] | undefined;
  listOf(element: string | ApexType, items: readonly Value[]): Value;
  mapOf(key: string | ApexType, value: string | ApexType, entries: readonly (readonly [Value, Value])[]): Value;
  jsonOf(object: ApexObject, suppressNulls: boolean): JsonValue | undefined;
}

export type JsonValue = Value | { items: readonly JsonValue[] } | { members: readonly (readonly [string, JsonValue])[] };

export interface ApexObjects {
  newObject(type: ApexType, native: unknown): Value;
  construct(type: ApexType, args: Value[]): Value;
  newInstance(type: ApexType): Value;
  blankObject(type: ApexType): Value;
  userClass(type: ApexType): { name: string; abstract: boolean } | undefined;
  createStub(type: ApexType | null, provider: Value): Value;
  userFields(obj: ApexObject): UserField[] | null;
  userMethods(obj: ApexObject, name: string): UserMethod[] | null;
  enumValue(type: string, name: string): Value;
  userEnumValue(type: string, name: string): Value | undefined;
  enumType(type: string): { native: string | undefined; constants: Value[] } | undefined;
  enumName(obj: ApexObject): string | undefined;
  qualifiedTypeName(obj: ApexObject): string;
}

export interface ApexTypes {
  findType(name: string, opts?: { byName: true }): ApexType | null;
  namespaceRequired(name: string): boolean;
  isAssignable(to: ApexType, from: ApexType): boolean;
}

export interface CallSite {
  readonly loc: SourceLoc;
  callStack(): StackFrame[];
  callerNamespace(): string | undefined;
  callerApiVersion(): number | undefined;
  everyCallerBefore(version: number): boolean;
  classSharing(): 'with' | 'without';
  debug(level: string, message: string): void;
  warn(message: string): void;
  runState<T>(key: object, init: () => T, carry?: (state: T, next: NativeContext) => T): T;
  classState<T>(key: object, init: () => T): T;
}

export interface ProjectFacts {
  sobject(name: string, opts?: SObjectLookup): SObjectDescribe | undefined;
  sobjectNames(): readonly string[];
  sobjectByKeyPrefix(prefix: string): SObjectDescribe | undefined;
  orgDomain(): string | undefined;
  orgSettings(): OrgSettings;
  hasPage(name: string): boolean;
  user(): UserSettings;
  runningTest(): boolean;
  runningLive(): boolean;
  isolatedTest(): boolean;
}

export interface OrgQuestions {
  query(soql: string, binds?: Map<string, Value> | null): Value;
  parseQuery(soql: string, binds?: Map<string, Value> | null): Query;
  sosl(text: string): SoslSearch;
}

export interface UserField {
  name: string;
  declaredBy: string;
  type: ApexType;
  transient: boolean;
  global: boolean;
  auraEnabled?: true;
  property?: true;
  get(): Value;
  set(v: Value): void;
}

export interface UserMethod {
  parameters: number;
  access: 'global' | 'public' | 'protected' | 'private';
  inherited: boolean;
  stubbed: boolean;
  call(): Value;
}

export interface FeatureParameter {
  name: string;
  type: 'Boolean' | 'Integer' | 'Date';
  value: string;
}

export interface UserSettings {
  id?: string;
  timeZone: string;
  locale: string;
  language?: string;
  currency?: string;
}

export interface SeedRecord {
  sobject: string;
  id: string;
  madeId?: true;
  fields: { name: string; value: Value }[];
  closedHours?: readonly string[];
}

export const defineNativeClasses = (classes: NativeClasses): NativeClasses => classes;
