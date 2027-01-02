import { ApexSyntaxError, parseAnonymous, parseClass, parseTrigger, type Annotation } from '@napex/apex-parser';
import { ApexException, Census, stackText, CensusAbort, NotImplementedError, type CensusHit, type GapKind, type Leavable, type FeatureParameter, type FlowRunnerPort, type JobRunnerPort, type OrgSchema, type NativeClasses, type SeedRecord, type UserSettings } from '@napex/apex-model';
import { withCensus, type TestMethodResult } from './run/census-verdict.ts';
import { ended, runAnonymous, runEntry as runMethodEntry, seedStates } from './host/entry.ts';
import { testFailure } from './run/exceptions.ts';
import { Hits } from './coverage/hits.ts';
import { transaction, type Transaction, type CommittedRun } from './run/transaction.ts';
import { type LoadedTrigger, Program, type ProgramParts } from './program/program.ts';
import { UnitProblem, type LaterUnit, type LaterUnits } from './program/later.ts';
import { Run, type CarriedStates, type DebugLine, type RunSettings } from './run/run.ts';
import { Worlds } from './program/world.ts';
import { NativeRegistry } from './program/registry.ts';
import { Checker, allClasses, buildClass, type UserClass, type CheckCache, type Choices, type CompileProblem, type ProjectNames, type StaticTypes } from '@napex/apex-type-checker';
import { runHost } from './host/run-host.ts';
import { NativeBug } from './program/native-bug.ts';
import type { LimitMode, OverLimit } from './run/heap-meter.ts';
import { ApexTimedOut } from './run/stop.ts';

export type { DebugLine } from './run/run.ts';
export type { TestMethodResult } from './run/census-verdict.ts';
export type { CarriedStates, CommittedRun, QueuedJob, Transaction } from './run/transaction.ts';
export { NativeRegistry } from './program/registry.ts';
export { UnitProblem, type LaterUnits } from './program/later.ts';
export type { LimitMode } from './run/heap-meter.ts';
export { ApexStopped, stoppable } from './run/stop.ts';
export { linesThatCount, unnamedLines } from './coverage/coverage-lines.ts';
export { ApexSyntaxError } from '@napex/apex-parser';

export interface RunResult {
  compiled: boolean;
  compileProblem: string | null;
  debug: DebugLine[];
  exception: { type: string; message: string; line: number | null; stackTrace?: string } | null;
  peakHeap?: number;
  /** Set when the run hit an unsupported feature. The other fields are then incomplete. */
  notImplemented: string | null;
  canLeaveOut?: Leavable;
}

export class TestRunError extends Error {}

export interface TestRun {
  className: string;
  compiled: boolean;
  compileProblem: string | null;
  methods: TestMethodResult[];
  /**
   * A coverage run only: for each source file, under the name it was loaded with, the lines this run hit, ascending.
   * A file nothing ran of is absent. `linesThatCount` gives the lines a file has to cover.
   */
  coverage?: Record<string, number[]>;
}

export interface Runtime {
  loadClass(source: string, file?: string, namespace?: string, apiVersion?: number | null): void;
  loadTrigger(source: string, file?: string, apiVersion?: number | null): void;
  runAnonymous(source: string, file?: string, committing?: CommittedRun): RunResult;
  runTests(className: string, methods?: string[]): TestRun;
  compileProblem(): LoadedProblem | null;
  compileProblems(): LoadedProblem[];
  transaction(states?: CarriedStates, ids?: Map<string, number>, user?: UserSettings): Transaction;
}

interface LoadedProblem {
  message: string;
  file: string;
  line: number;
}

function reached<D extends { name: string; missingFromStandard?: true } | undefined>(describe: D): D {
  if (describe?.missingFromStandard) throw new NotImplementedError(`${describe.name} is a standard object the standard schema does not have; \`napex check\` lists it as missing`, undefined, 'project-data');
  return describe;
}

export interface RuntimeOptions {
  nativeClasses: NativeClasses[];
  orgTypes?: OrgSchema;
  orgData?: readonly SeedRecord[];
  setupData?: readonly SeedRecord[];
  user?: UserSettings;
  labels?: ReadonlyMap<string, string>;
  translatedLabels?: ReadonlySet<string>;
  namespace?: string;
  featureParameters?: ReadonlyMap<string, FeatureParameter>;
  pages?: ReadonlySet<string>;
  names?: ProjectNames;
  flows?: FlowRunnerPort;
  jobs: JobRunnerPort;
  /** Told what the user should hear about a run that is neither its result nor a gap: a rule of the org that did not run (docs/explanation/design/project.md). The same message may come more than once. */
  warn?: (message: string) => void;
  checkCache?: CheckCache;
  census?: boolean;
  trace?: boolean;
  coverage?: boolean;
  heap?: LimitMode;
  timeout?: number;
  leaveOut?: readonly string[];
}

export const createRuntime = (options: RuntimeOptions): Runtime => runtimeFactory(options)(options.warn);

export function runtimeFactory(options: Omit<RuntimeOptions, 'warn'>): (warn?: (message: string) => void, later?: LaterUnits) => Runtime {
  const { orgTypes, setupData = [], user, labels, pages, featureParameters } = options;
  const merged = new WeakMap<readonly SeedRecord[], readonly SeedRecord[]>();
  const visible = (seed: readonly SeedRecord[]): readonly SeedRecord[] => {
    if (!setupData.length) return seed;
    if (!seed.length) return setupData;
    let list = merged.get(seed);
    if (!list) {
      const ids = new Set(seed.map((r) => r.id));
      merged.set(seed, (list = [...setupData.filter((r) => !ids.has(r.id)), ...seed]));
    }
    return list;
  };
  const orgData = visible(options.orgData ?? []);
  const existingIds = new Set((options.orgData ?? []).map((r) => r.id.slice(0, 15)));
  const schema: OrgSchema | undefined = orgTypes && {
    ...orgTypes,
    sobject: (name, opts) => (opts?.describing ? orgTypes.sobject(name, opts) : reached(orgTypes.sobject(name))),
  };
  const natives = new NativeRegistry();
  for (const p of options.nativeClasses) natives.use(p);
  if (options.flows) natives.use(options.flows.interviewTypes());
  const worlds = new Worlds(natives);
  const built = new Map<string, { source: string; made: [string, UserClass][] }>();
  const classesOf = (source: string, file: string | undefined, namespace: string | undefined, apiVersion: number | null | undefined): [string, UserClass][] => {
    const key = `${file}\0${namespace}\0${apiVersion}`;
    const held = built.get(key);
    if (held?.source === source) return held.made;
    const made = allClasses(buildClass(parseClass(source, file), undefined, apiVersion, namespace, (q) => natives.qualifiedName(q)));
    built.set(key, { source, made });
    return made;
  };
  const shared: Shared = { options, orgTypes, user, labels, pages, featureParameters, visible, orgData, existingIds, schema, natives, worlds, classesOf };
  return (warn, later) => newRuntime(shared, warn, later);
}

interface Shared extends Pick<RuntimeOptions, 'orgTypes' | 'user' | 'labels' | 'pages' | 'featureParameters'> {
  options: Omit<RuntimeOptions, 'warn'>;
  visible(seed: readonly SeedRecord[]): readonly SeedRecord[];
  orgData: readonly SeedRecord[];
  existingIds: ReadonlySet<string>;
  schema: OrgSchema | undefined;
  natives: NativeRegistry;
  worlds: Worlds;
  classesOf(source: string, file: string | undefined, namespace: string | undefined, apiVersion: number | null | undefined): [string, UserClass][];
}

function newRuntime(shared: Shared, warn: ((message: string) => void) | undefined, units: LaterUnits | undefined): Runtime {
  const { options, orgTypes, user, labels, pages, featureParameters, visible, orgData, existingIds, schema, natives, worlds, classesOf } = shared;
  const flowRunner = options.flows;
  const flowNames = flowRunner?.names;
  const census = options.census ? new Census() : undefined;
  const classes = new Map<string, UserClass>();
  const triggers: LoadedTrigger[] = [];
  const names = options.names && { ...options.names, hasTrigger: (name: string) => triggers.some((t) => t.name.toLowerCase() === name.toLowerCase()) || options.names!.hasTrigger(name) };
  const settings: RunSettings = { existingIds, warn, trace: options.trace, heap: options.heap, leaveOut: new Set(options.leaveOut?.map((what) => what.toLowerCase())) };
  const loadedFiles = new Set<string | undefined>();
  const askedFor = new Map<string, UnitProblem | null>();
  let loadedCheck: { problem: string | null; at: LoadedProblem | null; all: LoadedProblem[]; types: StaticTypes; choices: Choices; parts: ProgramParts; program: Program } | undefined;
  let programClasses: Map<string, UserClass>;
  let programTriggers: LoadedTrigger[];

  const addClasses = (into: Map<string, UserClass>, source: string, file: string | undefined, namespace: string | undefined, apiVersion: number | null | undefined): void => {
    for (const [key, cls] of classesOf(source, file, namespace, apiVersion)) {
      if (!namespace || !into.has(key)) into.set(key, cls);
      if (namespace) into.set(`${namespace}.${key}`.toLowerCase(), cls);
    }
  };
  const triggerOf = (source: string, file: string | undefined, apiVersion: number | null | undefined): LoadedTrigger => ({ ...parseTrigger(source, file), apiVersion });

  const loadLater = (wanted: readonly LaterUnit[]): UnitProblem | null => {
    const fresh = wanted.filter((u) => !loadedFiles.has(u.file));
    if (!fresh.length) return null;
    const { types, choices, parts } = loadedCheck!;
    const all = new Map(classes);
    const found: LoadedTrigger[] = [];
    try {
      for (const u of fresh) {
        if (u.kind === 'trigger') found.push(triggerOf(u.source, u.file, u.apiVersion));
        else addClasses(all, u.source, u.file, u.namespace ?? undefined, u.apiVersion);
      }
    } catch (err) {
      if (!(err instanceof ApexSyntaxError)) throw err;
      return new UnitProblem(err.message, { message: err.errors[0]!.message, file: err.file, line: err.errors[0]!.line });
    }
    const added = new Map([...all].filter(([key, cls]) => classes.get(key) !== cls));
    const checker = new Checker(all, natives, { types, choices, orgTypes, labels, flows: flowNames, names, cache: options.checkCache });
    const { problems } = checker.checkLoaded(added.values());
    for (const t of found) problems.push(...checker.checkTrigger(t).problems);
    const p = firstProblem(problems);
    if (p) return new UnitProblem(compileError(p).text, compileError(p).at);
    for (const u of fresh) loadedFiles.add(u.file);
    for (const [key, cls] of added) {
      classes.set(key, cls);
      programClasses.set(key, cls);
      const world = parts.world.classes as Map<string, UserClass>;
      if (!world.has(key)) world.set(key, cls);
    }
    triggers.push(...found);
    programTriggers.push(...found);
    return null;
  };

  const need = (key: string, wanted: () => readonly LaterUnit[]): void => {
    let problem = askedFor.get(key);
    if (problem === undefined) askedFor.set(key, (problem = loadLater(wanted())));
    if (problem) throw problem;
  };
  const later = units && {
    classNamed: (name: string) => need(`class ${name}`, () => units.classNamed(name)),
    triggersOn: (sobject: string) => need(`triggers ${sobject.toLowerCase()}`, () => units.triggersOn(sobject)),
  };

  const checkLoaded = () => {
    if (!loadedCheck) {
      const loaded = new Checker(classes, natives, { orgTypes, labels, flows: flowNames, names, cache: options.checkCache }).checkLoaded();
      for (const t of triggers) loaded.problems.push(...new Checker(classes, natives, { types: loaded.types, choices: loaded.choices, orgTypes, labels, flows: flowNames, names }).checkTrigger(t).problems);
      const p = firstProblem(loaded.problems);
      const { types, choices } = loaded;
      programClasses = new Map(classes);
      programTriggers = [...triggers];
      const parts: ProgramParts = { natives, classes: programClasses, world: worlds.over(classes), types, choices, triggers: programTriggers, schema, labels, translatedLabels: options.translatedLabels, namespace: options.namespace, featureParameters, pages, flowRunner, jobs: options.jobs, later };
      loadedCheck = { problem: p ? compileError(p).text : null, at: p ? compileError(p).at : null, all: loaded.problems.map((x) => compileError(x).at), types, choices, parts, program: new Program(parts) };
    }
    return loadedCheck;
  };

  return {
    loadClass(source, file, namespace, apiVersion) {
      addClasses(classes, source, file, namespace, apiVersion);
      loadedFiles.add(file);
      loadedCheck = undefined;
      askedFor.clear();
    },

    loadTrigger(source, file, apiVersion) {
      const t = triggerOf(source, file, apiVersion);
      loadedFiles.add(file);
      const at = triggers.findIndex((x) => x.name.toLowerCase() === t.name.toLowerCase());
      if (at >= 0) triggers[at] = t;
      else triggers.push(t);
      loadedCheck = undefined;
      askedFor.clear();
    },

    compileProblem: () => checkLoaded().at,

    compileProblems: () => checkLoaded().all,

    transaction(states, ids = new Map(), as = user) {
      const loaded = checkLoaded();
      const interp = new Run(runHost, loaded.program, { ...settings, orgData, liveIds: ids, user: as });
      return transaction(interp, states);
    },

    runAnonymous(source, file = '<anonymous>', committing) {
      const result: RunResult = { compiled: true, compileProblem: null, debug: [], exception: null, notImplemented: null };
      let unit;
      try {
        unit = parseAnonymous(source, file);
      } catch (err) {
        if (!(err instanceof ApexSyntaxError)) throw err;
        return { ...result, compiled: false, compileProblem: err.message };
      }
      const loaded = checkLoaded();
      if (loaded.problem) return { ...result, compiled: false, compileProblem: loaded.problem };
      const checked = new Checker(classes, natives, { types: loaded.types, choices: loaded.choices, orgTypes, labels, flows: flowNames, names }).checkAnonymous(unit);
      const problem = firstProblem(checked.problems);
      if (problem) return { ...result, compiled: false, compileProblem: problem.message };
      const program = new Program({ ...loaded.parts, types: checked.types, choices: checked.choices });
      const interp = new Run(runHost, program, { ...settings, orgData, liveIds: committing?.ids, user });
      try {
        if (committing?.states) seedStates(interp, committing.states);
        runAnonymous(interp, unit);
        if (committing) interp.keepingLog(() => committing.committed(transaction(interp, undefined)));
      } catch (err) {
        if (err instanceof UnitProblem) return { ...result, compiled: false, compileProblem: err.message };
        if (err instanceof ApexException) result.exception = { type: err.type, message: err.message, line: err.loc?.line ?? null };
        else if (err instanceof NativeBug) result.exception = { type: 'Napex bug', message: err.message.replace(/^Napex bug: /, ''), line: null, stackTrace: err.jsStack };
        else if (err instanceof NotImplementedError) Object.assign(result, { notImplemented: err.message, ...offered(err) });
        else if (err instanceof RangeError && /call stack/i.test(err.message)) {
          result.notImplemented = 'not implemented: Apex call depth beyond the JS stack (run Node with --stack-size=4000)';
        } else throw err;
      }
      result.debug = [...interp.debugLog];
      warnOverLimit(interp, file, warn);
      return { ...result, ...peakOf(interp) };
    },

    runTests(className, only) {
      const cls = classes.get(className.toLowerCase());
      if (!cls) throw new TestRunError(`no class ${className} is loaded`);
      if (!hasAnnotation(cls.decl.annotations, 'istest')) throw new TestRunError(`${cls.name} is not a test class (no @IsTest)`);
      const run: TestRun = { className: cls.name, compiled: true, compileProblem: null, methods: [] };
      const loaded = checkLoaded();
      if (loaded.problem) return { ...run, compiled: false, compileProblem: loaded.problem };
      const methods = [...cls.methods.values()].flat();
      const isTest = (m: (typeof methods)[number]) => hasAnnotation(m.annotations, 'istest') || m.modifiers.includes('testmethod');
      const wanted = only?.map((n) => n.toLowerCase());
      const tests = methods
        .filter((m) => isTest(m) && (!wanted || wanted.includes(m.name.toLowerCase())))
        .sort((a, b) => a.name.localeCompare(b.name));
      if (wanted) {
        const missing = wanted.filter((n) => !tests.some((m) => m.name.toLowerCase() === n));
        if (missing.length) throw new TestRunError(`${cls.name} has no test method ${missing.join(', ')}`);
      }
      const setups = methods.filter((m) => hasAnnotation(m.annotations, 'testsetup'));
      const inherited = cls.decl.extends ? `not implemented: a test class that extends another (${cls.name} extends ${cls.decl.extends.name})` : null;
      const seeAllData = (anns: Annotation[]) => anns.find((a) => a.name.toLowerCase() === 'istest')?.params.seealldata?.toLowerCase() === 'true';
      const hits = options.coverage && !census ? new Hits() : undefined;
      const classStates = new Map<object, unknown>();
      const newRun = (seeAll?: boolean) => new Run(runHost, loaded.program, { ...settings, orgData: visible(seeAll ? (options.orgData ?? []) : []), test: true, timeout: options.timeout, isolated: !seeAll, user, census, hits, classStates });

      let setup: { states: CarriedStates } | { failure: Omit<TestMethodResult, 'name' | 'ms'> } | undefined;
      let setupHits: CensusHit[] = [];
      let setupLeftOut: Leavable[] = [];
      if (setups.length && tests.length) {
        census?.take();
        const interp = newRun();
        const outcome = runEntry(interp, () => {
          setups.forEach((m) => runMethodEntry(interp, cls, m));
          ended(interp, 'test');
        });
        warnOverLimit(interp, `${cls.name} @TestSetup`, warn);
        setup = outcome.outcome === 'Pass' ? { states: interp.carriedStates() } : { failure: outcome };
        setupLeftOut = [...interp.leftOut];
        setupHits = (census?.take() ?? []).map((h) => ({ ...h, at: `@TestSetup ${h.at}` }));
      }

      for (const m of tests) {
        census?.take();
        const start = performance.now();
        let result: Omit<TestMethodResult, 'name' | 'ms'>;
        const leftOut = new Set(setupLeftOut);
        const seesData = seeAllData(cls.decl.annotations) || seeAllData(m.annotations);
        if (inherited) {
          result = { outcome: 'Fail', message: null, stackTrace: null, notImplemented: inherited };
        } else if (setup && 'failure' in setup) {
          result = { ...setup.failure, debug: [...(setup.failure.debug ?? [])] };
        } else {
          const interp = newRun(seesData);
          if (setup) seedStates(interp, setup.states);
          result = runEntry(interp, () => {
            runMethodEntry(interp, cls, m);
            ended(interp, 'test');
          });
          warnOverLimit(interp, `${cls.name}.${m.name}`, warn);
          interp.leftOut.forEach((what) => leftOut.add(what));
          result = { ...result, ...peakOf(interp) };
        }
        if (census) result = withCensus(result, [...setupHits, ...census.take()]);
        run.methods.push({ name: m.name, ...result, ...(seesData ? { seeAllData: true as const } : {}), ...(leftOut.size ? { leftOut: [...leftOut] } : {}), ms: performance.now() - start });
      }
      if (hits) run.coverage = hits.byFile();
      return run;
    },
  };
}

function firstProblem(problems: readonly CompileProblem[]): CompileProblem | undefined {
  const met = problems.find((p) => p.gap);
  if (met) throw new NotImplementedError(met.gap!, met.loc);
  return problems[0];
}

function compileError({ message, loc }: { message: string; loc: { file: string; line: number } }): { text: string; at: LoadedProblem } {
  const shown = message.trimStart();
  return { text: `${shown} (${loc.file}:${loc.line})`, at: { message: shown, file: loc.file, line: loc.line } };
}

const megabytes = (bytes: number): number => Number((bytes / 1_000_000).toFixed(1));

const overLimit = ({ bytes, limit }: OverLimit): string => `about ${megabytes(bytes)} MB heap, limit ${megabytes(limit)} MB (approximate)`;

function warnOverLimit({ heap }: Run, what: string, warn: RuntimeOptions['warn']): void {
  if (heap?.over) warn?.(`${what}: ${overLimit(heap.over)}`);
}

const peakOf = ({ heap }: Run): { peakHeap?: number } => (heap ? { peakHeap: heap.peak } : {});

function hasAnnotation(annotations: Annotation[], name: string): boolean {
  return annotations.some((a) => a.name.toLowerCase() === name);
}

const offered = ({ canLeaveOut }: NotImplementedError): { canLeaveOut?: Leavable } => (canLeaveOut ? { canLeaveOut } : {});

function runEntry(interp: Run, fn: () => void): Omit<TestMethodResult, 'name' | 'ms'> {
  const gap = (feature: string, gapKind?: GapKind) => ({ outcome: 'Fail' as const, message: null, stackTrace: null, notImplemented: feature, ...(gapKind && { gapKind }), debug: [...interp.debugLog] });
  try {
    fn();
    return { outcome: 'Pass', message: null, stackTrace: null, debug: [...interp.debugLog] };
  } catch (err) {
    if (err instanceof ApexTimedOut) return { outcome: 'Fail', timedOut: true, message: err.message, stackTrace: stackText(err.frames), debug: [...interp.debugLog] };
    if (err instanceof UnitProblem) return { outcome: 'Fail', message: `compile error: ${err.message}`, stackTrace: null, debug: [...interp.debugLog] };
    try {
      if (err instanceof ApexException) return { outcome: 'Fail', ...testFailure(interp, err), debug: [...interp.debugLog] };
      throw err;
    } catch (e) {
      if (e instanceof NotImplementedError) return { ...gap(e.message, e.kind), ...offered(e) };
      if (e instanceof RangeError && /call stack/i.test(e.message)) return gap('not implemented: Apex call depth beyond the JS stack (run Node with --stack-size=4000)');
      if (interp.census && e instanceof CensusAbort) return gap(`not implemented: ${e.message}`);
      if (interp.census && e instanceof Error) return gap(`not implemented: census crash: ${e.constructor.name}: ${e.message.split('\n')[0]}`);
      if (e instanceof NativeBug) return { outcome: 'Fail', message: e.message, stackTrace: e.jsStack, debug: [...interp.debugLog] };
      throw e;
    }
  }
}
