// The public plugin API. The standard library is written against exactly this
// API, so anything the stdlib can do, a third-party plugin can do too.

import type { ApexException, SourceLoc, TriggerChain } from './errors.ts';
import type { ApexObject, ApexType, Value } from './values.ts';
import type { CachePartition, SObjectDescribe } from './sobject-schema.ts';
import type { Query } from './query.ts';
import type { SoslSearch } from './sosl.ts';
import type { OrgSettings } from './org-settings.ts';
import type { FlowRunnerPort, InvocableAction } from './flows.ts';
import type { Census } from './census.ts';

export * from './values.ts';
export * from './errors.ts';
export * from './namespaces.ts';
export * from './sobject-schema.ts';
export * from './sobjects.ts';
export * from './ids.ts';
export * from './query.ts';
export * from './filter-logic.ts';
export * from './date-functions.ts';
export * from './sosl.ts';
export * from './temporal.ts';
export * from './blob.ts';
export * from './org-settings.ts';
export * from './flows.ts';
export * from './census.ts';
export * from './clock.ts';
export * from './java-hash.ts';

/**
 * Run-state key of System.runAs: the interpreter pushes the Id of the user a block runs as, the stdlib reads the
 * running user from it (cases tests/Tst_RunAs). The key is shared so the two packages need not import each other.
 */
export const RUN_AS_STATE: object = { name: 'RunAs' };

/**
 * Run-state key of system mode: its `depth` is above zero while code runs with `as system`, WITH SYSTEM_MODE or
 * AccessLevel.SYSTEM_MODE, which check none of the running user's permissions (docs/explanation/design/access.md).
 */
export const SYSTEM_MODE_STATE: object = { name: 'SystemMode' };

/** Run-state key of explicit user mode: its `depth` is above zero while code runs with `as user`, WITH USER_MODE or AccessLevel.USER_MODE (docs/explanation/design/access.md). */
export const USER_MODE_STATE: object = { name: 'UserMode' };

/** The users of the `runAs` blocks being run, outermost first. null stands for a user without an Id (an unsaved record). */
export interface RunAsState {
  users: (string | null)[];
}

export interface Plugin {
  /** Unique name, e.g. "stdlib/system" or "fake/docgen". */
  name: string;
  register(registry: Registry): void;
}

export interface Registry {
  /**
   * Defines a native (TypeScript-implemented) Apex class, or adds members to
   * one already defined. Names are case-insensitive, as in Apex.
   */
  defineClass(name: string, def: NativeClassDef): void;
  /**
   * Runs inline SOQL (docs/explanation/design/data.md): the rows as a List of the queried
   * SObject type, or an Integer for COUNT(). One plugin provides it.
   */
  defineQueryEngine(engine: (ctx: NativeContext, query: Query) => Value): void;
  /** Runs inline SOSL: the List of Lists of rows that Search.query returns. One plugin provides it. */
  defineSearchEngine(engine: (ctx: NativeContext, search: SoslSearch) => Value): void;
  /**
   * What a plugin does around @future methods, which the runtime queues itself: `onCall` when one is called and queued,
   * in the caller's context; `around` runs the queued call, in the job's context. One plugin provides it.
   */
  defineFutureHooks(hooks: FutureHooks): void;
  /** Renders a stored email template for a who and a what (`NativeContext.renderEmailTemplate`). One plugin provides it. */
  defineEmailRenderer(renderer: (ctx: NativeContext, templateId: string | null, whoId: string | null, whatId: string | null) => RenderedEmail): void;
}

/** The subject and bodies of a rendered email template: a text template has no HTML body (null), a Lightning one no plain body (empty). */
export interface RenderedEmail {
  subject: string | null;
  plainTextBody: string | null;
  htmlBody: string | null;
}

export interface FutureHooks {
  onCall(ctx: NativeContext): void;
  /** `callout`: the method is `@future(callout=true)`. */
  around(ctx: NativeContext, run: () => void, callout: boolean): void;
  /** Called as the call is queued; what it returns is told how the job ended. */
  track?(ctx: NativeContext, className: string, method: string): ((status: 'Completed' | 'Failed') => void) | undefined;
}

export interface NativeClassDef {
  /** Namespace the class also answers to, e.g. "System" for System.Math. */
  namespace?: string;
  /**
   * Type parameters of a generic class, e.g. ["K", "V"] for Map. An argument
   * whose parameter type is one of them is converted to the object's type
   * argument before the call, as Apex widens `1` to `1.0` in a List<Double>.
   */
  typeParams?: string[];
  /** Other names the class answers to, e.g. "ApexPages.PageReference" for PageReference. A class that shares its name with an object is defined as "System.Location" with the alias "Location". */
  aliases?: string[];
  /** Static methods, by name. An array declares overloads. */
  statics?: Record<string, NativeMethod | NativeMethod[]>;
  /** Instance methods on values of this type, e.g. String.length(). `args[0]`... are the call arguments; `self` is the receiver. */
  instance?: Record<string, NativeInstanceMethod | NativeInstanceMethod[]>;
  /**
   * Constructors, for `new Name<Args>(args)`. The runtime creates the object
   * (its type carries the type arguments); the constructor fills in `native`.
   * Collection creators (`new List<T>{a, b}`, `new Map<K, V>{k => v}`) call
   * the no-argument constructor, then `add(x)` or `put(k, v)` per element.
   */
  constructors?: NativeConstructor[];
  /**
   * The constructors listed are all the class has: `new` with any other
   * arguments is a compile error, as in the org. Without it an unlisted
   * constructor is a gap (not implemented).
   */
  exactConstructors?: boolean;
  /**
   * The native superclass, e.g. "Exception" for ListException. Instances are
   * assignable to it and inherit its instance methods and its `raised` hook.
   */
  superclass?: string;
  /**
   * Whether user classes may extend this class, as `class MyException extends
   * Exception`. Such subclasses inherit its instance methods, and its
   * constructors whenever none of their own fit the arguments.
   */
  extensible?: boolean;
  /**
   * Exception classes: fills in `native` for an exception that native code
   * raised (an ApexException without an object), when Apex code catches it.
   * `ctx.callStack()` is the stack where it was raised (docs/explanation/design/language.md).
   */
  raised?(ctx: NativeContext, self: ApexObject, error: ApexException): void;
  /**
   * Copies `self.native` for a copy of the object, as serializing it for an
   * async job does (NativeContext.copy). `copy` copies a nested value; it
   * keeps shared references shared. Without it, an object with native state
   * cannot be copied.
   */
  copy?(ctx: NativeContext, self: ApexObject, copy: (v: Value) => Value): unknown;
  /**
   * Public instance fields, name → Apex type (`Database.DmlOptions.optAllOrNone`).
   * Their values live in the object's `fields`, keyed by the declared name; the
   * constructor sets them (an unset one reads as null).
   */
  fields?: Record<string, string>;
  /** Takes a named constructor argument, `new X(a = 1)`, after the constructor with no parameters; false for a name the class does not have. */
  namedArgument?(ctx: NativeContext, self: ApexObject, name: string, value: Value): boolean;
  /** Names of `fields` that read as null whatever was assigned. */
  writeOnlyFields?: string[];
  /** Static methods the platform removed after an API version, by name: `{ getSalesforceBaseUrl: 58 }`. Calling one is a compile error. */
  removedStatics?: Record<string, number>;
  /** Static methods the platform does not have at all, by name (`System.isFinalizer`): calling one is a compile error. Methods merely not implemented here stay out of this list. */
  absentStatics?: string[];
  /** Every method name Apex documents for the class. Present means an instance call of a name neither listed nor built is a compile error; without it, it is a gap. */
  documentedMethods?: string[];
  /**
   * Every read-only property of an instance, by name: `location.latitude`. The checker takes the list as complete: assigning one is the
   * compile error "Variable is not visible", reading another name "Variable does not exist" (cases sobjects/185, 186).
   */
  getters?: Record<string, { type: string; get(self: ApexObject): Value }>;
  /** Instances cannot be compared with `<`, `<=`, `>` or `>=`: a compile error. */
  noInequality?: true;
  /** Names of `fields` that Apex code may read but not assign: assigning one is the compile error "Variable is not visible". */
  readOnlyFields?: string[];
  /** Static properties, read-only, by name: `Trigger.new`. */
  properties?: Record<string, NativeProperty>;
  /**
   * Static members named by data, not declared: `SObjectType.Account`. Asked after
   * `properties`; undefined when the class has no member of that name.
   */
  staticLookup?(ctx: NativeContext, name: string): { type: string; value: Value } | undefined;
  /** Instance members named by data: `SObjectType.Account.fields.Name`. Asked after `fields`; undefined when there is none. */
  memberLookup?(ctx: NativeContext, self: ApexObject, name: string): { type: string; value: Value } | undefined;
  /**
   * An enum: its constants, in order. `Name.CONSTANT` is the constant; it
   * prints as its name and has the methods every enum constant has.
   */
  enumValues?: string[];
}

/** A static property of a native class. */
export interface NativeProperty {
  /** The Apex type of its value. */
  type: string;
  get(ctx: NativeContext): Value;
  /** Present on a property Apex code may assign (`RestContext.request = req`); without it, assigning is a gap. */
  set?(ctx: NativeContext, value: Value): void;
}

/** One frame of the Apex call stack. */
export interface StackFrame {
  /** As Apex prints it: "Class.Foo.bar", "AnonymousBlock". null where the runtime does not know Apex's name for the frame. */
  name: string | null;
  line: number;
  /** A frame in platform code: printed "(System Code)", without a line. */
  system?: true;
}

/** When a trigger runs, as a trigger names it: `before insert`. */
export type TriggerEvent = `${'before' | 'after'} ${'insert' | 'update' | 'delete' | 'undelete'}`;

/** A trigger's uncaught exception (NativeContext.runTriggers). */
export interface TriggerFailure {
  /** The trigger's name. */
  trigger: string;
  /** "Type: message", as a test failure reports it. */
  message: string;
  /** Its stack trace inside the trigger, innermost frame first. */
  stackTrace: string;
  /** Set when the exception that ended the trigger came from a chain of triggers that failed (`ApexException.triggerChain`). */
  chain?: TriggerChain;
}

/** Kinds of async job that run in a test at Test.stopTest (docs/explanation/design/tests.md). */
export type AsyncKind = 'future' | 'queueable' | 'batch' | 'scheduled';

/**
 * Parameter and return types, as Apex type names ("Integer", "Object",
 * "List<String>"). The runtime uses them to pick overloads; the type checker
 * will use them to check calls. Keep them accurate.
 */
export interface NativeSignature {
  params: string[];
  returns: string;
}

export interface NativeMethod extends NativeSignature {
  impl(ctx: NativeContext, args: Value[]): Value | void;
}

export interface NativeInstanceMethod extends NativeSignature {
  impl(ctx: NativeContext, self: Value, args: Value[]): Value | void;
}

/**
 * Parameter types as in NativeSignature. A type variable (`T`, `K`, `V`)
 * accepts any value at runtime; generic arguments are not checked at runtime
 * (`List<T>` accepts any List).
 */
export interface NativeConstructor {
  params: string[];
  impl(ctx: NativeContext, self: ApexObject, args: Value[]): void;
}

/** What native code can see and do while it runs. */
export interface NativeContext {
  /** Where the call happened in Apex source. */
  readonly loc: SourceLoc;
  /** The gap census of this run, when it is one: a place that can go on past a Gap records it here (docs/explanation/design/tests.md). */
  readonly census: Census | undefined;
  /** Writes a USER_DEBUG line to the debug log. */
  debug(level: string, message: string): void;
  /** Apex `==` semantics: Strings compare case-insensitively, numbers by value, objects through their `equals()`. */
  equals(a: Value, b: Value): boolean;
  /** String.valueOf semantics, including user `toString()` overrides. */
  toString(v: Value): string;
  /** The declared type, lowercase, of argument `i` of the call that passed `args`; undefined where it is not known. */
  declaredType(args: Value[], i: number): string | undefined;
  /**
   * Calls an instance method on an object with virtual dispatch, so native
   * code reaches user overrides (compareTo, execute, ...).
   */
  call(self: Value, method: string, args: Value[]): Value;
  /**
   * Apex `hashCode()`: user overrides, then the native class's `hashCode`, then
   * identity for objects; primitives hash by value.
   */
  hashCode(v: Value): number;
  /** Creates an object of a native class, e.g. the Set that Map.keySet() returns. */
  newObject(type: ApexType, native: unknown): Value;
  /** The Apex call stack here, innermost frame first. */
  callStack(): StackFrame[];
  /** The namespace of the package whose code makes this call (`npe03` in a class of that source folder); undefined in the project's own code. */
  callerNamespace(): string | undefined;
  /**
   * The class a name denotes, as Type.forName finds it: case-insensitive,
   * with the class's own spelling. null if there is none.
   */
  findType(name: string): ApexType | null;
  /** Whether a value of type `from` can be assigned to `to` (Type.isAssignableFrom). */
  isAssignable(to: ApexType, from: ApexType): boolean;
  /** `new T(args)` for a user or native class. */
  construct(type: ApexType, args: Value[]): Value;
  /** `type.newInstance()`: refuses what the org refuses to make without arguments. */
  newInstance(type: ApexType): Value;
  /**
   * State that lasts for one run (one anonymous script or one test method),
   * shared by every call: created by `init` on first use. An org's records
   * live here (docs/explanation/design/data.md). `carry` copies the state a test class's
   * @TestSetup left for each of its test methods; without it, each method
   * starts with fresh state (docs/explanation/design/tests.md).
   */
  runState<T>(key: object, init: () => T, carry?: (state: T) => T): T;
  /**
   * The describe of an SObject type from the org's mirror, by case-insensitive name. A standard object the schema lacks (source customizes it) is a Gap
   * whatever the code does with it, unless the caller only describes it (`describing`: its name, label, flags; its fields are partial and a Gap of their own).
   */
  sobject(name: string, opts?: { describing?: true }): SObjectDescribe | undefined;
  /** The value of a custom label of the project's source by case-insensitive name (`Sb_Hello`, `ns.Label`); undefined for a name the source lacks, and a Gap when the project has no labels source. */
  customLabel(name: string): string | undefined;
  /** The feature parameters of the project's source, by lowercase name, with the value each starts at (FeatureManagement). */
  featureParameters(): ReadonlyMap<string, FeatureParameter>;
  /** Whether the project's own source has a Visualforce page of the name (case-insensitive): `Page.<name>` is its `/apex/<name>`. */
  hasPage(name: string): boolean;
  /** The API names of every SObject the org's mirror lists, or none without a mirror. */
  sobjectNames(): readonly string[];
  /** The describe of the SObject whose record Ids start with the key prefix (`001` → Account). */
  sobjectByKeyPrefix(prefix: string): SObjectDescribe | undefined;
  /** The records of a custom metadata type (`Widget__mdt`) in the org's mirror: field API name to value. */
  customMetadata(type: string): readonly Readonly<Record<string, string | number | boolean | null>>[];
  /** The org's My Domain host (`acme.my.salesforce.com`) from the mirror, or undefined if the mirror does not hold it. */
  orgDomain(): string | undefined;
  /** The Platform Cache partitions the project's source defines; none without a schema. */
  cachePartitions(): readonly CachePartition[];
  /** The org's settings the platform layer reads: each true, false or unread (docs/explanation/design/saves.md). Every setting is unread without a mirror. */
  orgSettings(): OrgSettings;
  /** Whether the run models a building user who cannot see the schema's `hidden` fields (a recorded org's schema); without one, no field is hidden. */
  hidesFields(): boolean;
  /**
   * The org's existing records this run sees: the user's seed data for
   * anonymous Apex and for tests with SeeAllData=true, else none (docs/explanation/design/data.md).
   */
  orgData(): readonly SeedRecord[];
  /** Whether the user's seed data holds a record of this Id, seen or not: a save that points a lookup at it finds it, as the org does, though a test without SeeAllData cannot read it. */
  orgHolds(id: string): boolean;
  /** The running user's settings: Datetimes print in their time zone, numbers and dates in their locale. */
  user(): UserSettings;
  /** Tells the user something about the run that is neither its result nor a gap: a rule of the org that is not in source and did not run (docs/explanation/design/project.md). */
  warn(message: string): void;
  /** The Flow runner, or undefined when the run was given no flows (spec #52). */
  flowRunner(): FlowRunnerPort | undefined;
  /** The @InvocableMethod of a user class by name (case-insensitive), as a flow's Apex action calls it; undefined for a class without one. */
  invocable(className: string): InvocableAction | undefined;
  /** Whether this run is a test method or @TestSetup (Test.isRunningTest). */
  runningTest(): boolean;
  /** Whether this is a transaction of a live org (a component preview, docs/explanation/design/preview.md): a call from a component when `asyncKind()` is null, else a job it queued. */
  runningLive?(): boolean;
  /** A live org's Id counters, which no transaction's rollback rewinds; undefined in any other run. */
  idCounters?(): Map<string, number> | undefined;
  /**
   * A value another transaction of a live org made, as this run's own: enum constants and objects rebound to its
   * classes. `types` gets the names of the types it holds. A value that cannot be held is a Gap.
   */
  adopt?(v: Value, types?: Set<string>): Value;
  /** What `new T()` does on a user class: `impossible` without a no-argument constructor or for an abstract one. */
  construction?(type: ApexType): 'plain' | 'runsCode' | 'impossible';
  /** The sharing of the class whose code made this call: `without` when the nearest class that declares its sharing says `without sharing`, `with` otherwise (docs/explanation/design/access.md). */
  classSharing(): 'with' | 'without';
  /** The API version of the class whose code made this call; undefined for the anonymous script, a trigger, and a class whose version is not known. */
  callerApiVersion(): number | undefined;
  /**
   * Queues an async job of this run (docs/explanation/design/tests.md). In a test it runs at
   * Test.stopTest or when the method ends, with a call stack of its own; in
   * anonymous Apex it never runs, as it would after the script.
   */
  enqueue(kind: AsyncKind, run: (ctx: NativeContext) => void, name?: string, failed?: (ctx: NativeContext) => void): void;
  /** A mark of the queue's position now: jobs queued from here on are those \`queuedJobsSince\` lists. */
  jobMark(): number;
  /** The kinds of the jobs queued since the mark and still waiting. */
  queuedJobsSince(mark: number): AsyncKind[];
  /** Drops the waiting jobs queued since the mark, or only those of one kind. */
  dropJobsSince(mark: number, only?: AsyncKind): void;
  /** Runs every queued job, and those they queue, in order (Test.stopTest). */
  runQueuedJobs(): void;
  /** The kind of async job running now, or null outside one (System.isFuture, ...). */
  asyncKind(): AsyncKind | null;
  /**
   * A copy of a value as an async job gets it: objects and collections copied
   * all the way down, shared references kept shared, as serialization does.
   */
  copy(v: Value): Value;
  /** Whether a value is an instance of the named type: its class, a superclass or an interface, user or system. */
  instanceOf(v: Value, type: string): boolean;
  /**
   * Runs SOQL given as a string (Database.query): as inline SOQL. Its bind
   * variables are the keys of `binds` (lowercase names), or without a map the
   * locals of the code that called Database.query.
   */
  query(soql: string, binds?: Map<string, Value> | null): Value;
  /** A stored email template rendered for a who and a what, as Messaging.renderStoredEmailTemplate does; raises its errors and Gaps. */
  renderEmailTemplate(templateId: string | null, whoId: string | null, whatId: string | null): RenderedEmail;
  /** Parses SOSL given as a string (Search.query), as inline SOSL is parsed. Text the parser rejects is a NotImplementedError. */
  sosl(text: string): SoslSearch;
  enumName(obj: ApexObject): string | undefined;
  userEnumValue(type: string, name: string): Value | undefined;
  /** A constant of a native enum (NativeClassDef.enumValues): `enumValue('TriggerOperation', 'BEFORE_INSERT')`. */
  enumValue(type: string, name: string): Value;
  /**
   * Test.createStub: an object of a user class or interface whose methods
   * call the StubProvider's handleMethodCall. Raises the org's refusals; null
   * if the org gives none for the type.
   */
  createStub(type: ApexType | null, provider: Value): Value;
  /** Whether any loaded trigger is on the SObject (by its API name); with an event, whether one runs on that event. */
  hasTriggers(sobject: string, event?: TriggerEvent): boolean;
  /** The names of the loaded triggers on the SObject (by its API name), in load order; with an event, those that run on it. */
  triggerNames(sobject: string, event?: TriggerEvent): string[];
  /**
   * Runs the triggers on an SObject for one event, in the order they were
   * loaded, each on a call stack of its own (docs/explanation/design/saves.md). The plugin that
   * calls this sets up what `Trigger.new` and the rest return. The first
   * trigger to throw stops the rest; its failure is returned, not thrown.
   * With `only`, runs just the trigger of that name.
   */
  runTriggers(sobject: string, event: TriggerEvent, only?: string): TriggerFailure | null;
  /** The stack trace of an uncaught exception as `getStackTraceString` gives it, innermost frame first; empty when raised in platform code. */
  stackTraceOf(err: ApexException): string;
  /**
   * The instance fields and properties of a user object, superclasses' first,
   * each class's in source order; null for an object of no user class. A
   * property's get and set run its accessors.
   */
  userFields(obj: ApexObject): UserField[] | null;
  /**
   * A user object with every field null, built without running constructors
   * or initializers, as JSON.deserialize builds one (case json/011). null if
   * the type is no user class that can be instantiated.
   */
  blankObject(type: ApexType): Value;
  /** Whether a user class is declared `global`; undefined for a type that is no user class. */
  classIsGlobal(type: ApexType): boolean | undefined;
}

/** A field or property of a user object (NativeContext.userFields). */
export interface UserField {
  /** As declared. */
  name: string;
  /** The class that declares it. */
  declaredBy: string;
  /** Its declared type, resolved. */
  type: ApexType;
  transient: boolean;
  /** Declared `global`. */
  global: boolean;
  /** Annotated `@AuraEnabled`: a component sees the member (docs/explanation/design/preview.md). */
  auraEnabled?: true;
  get(): Value;
  set(v: Value): void;
}

/** A feature parameter of source (`featureParameters/`): its API name, data type and the value it starts at, as text (`false`, `0`, `2020-01-01`). */
export interface FeatureParameter {
  name: string;
  type: 'Boolean' | 'Integer' | 'Date';
  value: string;
}

/** The running user's settings that change what code prints (NativeContext.user). */
export interface UserSettings {
  /** The User's Id, when the run is not as the run's own user (a preview's chosen user, docs/explanation/design/preview.md). */
  id?: string;
  /** An IANA time zone, as User.TimeZoneSidKey: `Europe/Paris`. */
  timeZone: string;
  /** As User.LocaleSidKey: `da_DK`. */
  locale: string;
  /** As User.LanguageLocaleKey: `da`. en_US when not given. */
  language?: string;
  /** The org's currency (`--currency DKK`), which a single-currency org's `UserInfo.getDefaultCurrency()` answers; USD when not given. */
  currency?: string;
}

/** The settings when none are given: GMT and en_US. */
/** The hidden native class whose statics the runtime calls for `Widget__mdt.getAll()` and `getInstance()`, with the type's name as the first argument. */
export const CUSTOM_METADATA_CLASS = '$CustomMetadata';

/** The hidden native class whose statics the runtime calls for `Setting__c.getOrgDefaults()`, `getInstance()` and the rest, with the type's name as the first argument. */
export const CUSTOM_SETTING_CLASS = '$CustomSetting';

export const DEFAULT_USER: UserSettings = { timeZone: 'GMT', locale: 'en_US' };

/** A record of the org's existing data, from the user's seed files (docs/explanation/design/data.md). */
export interface SeedRecord {
  /** The SObject's API name, as the mirror spells it. */
  sobject: string;
  /** Its 18-character Id. */
  id: string;
  /** Its fields, Id first. */
  fields: { name: string; value: Value }[];
}

/** Identity helper that gives plugin authors type checking. */
export const definePlugin = (plugin: Plugin): Plugin => plugin;
