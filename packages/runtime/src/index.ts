import { ApexSyntaxError, parseAnonymous, parseClass, parseTrigger, type Annotation } from '@napex/parser';
import { ApexException, Census, CensusAbort, NotImplementedError, type CensusHit, type FeatureParameter, type OrgSchema, type Plugin, type SeedRecord, type UserSettings } from "@napex/plugin-api";
import { withCensus } from './census.ts';
import { Hits } from './interpreter/hits.ts';
import { transaction, type CarriedStates, type Transaction } from './interpreter/transaction.ts';
import { Interpreter, allClasses, buildClass, type DebugLine, type LoadedTrigger, type UserClass } from './interpreter.ts';
import { Worlds, type World } from './interpreter/world.ts';
import { NativeRegistry } from './registry.ts';
import { FlowRunner, type FlowDefinition } from '@napex/flow';
import { Checker, linkStubs, type CheckCache, type Choices, type StaticTypes } from '@napex/types';

export type { DebugLine } from './interpreter.ts';
export type { AuraMethod, CarriedStates, QueuedJob, Transaction } from './interpreter/transaction.ts';
export { NativeRegistry } from './registry.ts';
export { ApexStopped, stoppable } from './interpreter/stop.ts';
export { linesThatCount } from './interpreter/coverage-lines.ts';
export { ApexSyntaxError } from '@napex/parser';

/** The outcome of running anonymous Apex. Same shape as a conformance recording. */
export interface RunResult {
  compiled: boolean;
  compileProblem: string | null;
  debug: DebugLine[];
  /** An uncaught Apex exception, e.g. { type: "System.MathException", message: "Divide by 0" }. */
  exception: { type: string; message: string; line: number | null } | null;
  /** Set when the run hit an unsupported feature. The other fields are then incomplete. */
  notImplemented: string | null;
}

/** A test run asked for a class or method that is not there, or not a test. */
export class TestRunError extends Error {}

/** One test method's outcome, as the org's test results report it. */
export interface TestMethodResult {
  name: string;
  outcome: 'Pass' | 'Fail';
  /** A failure's "Type: message", e.g. "System.AssertException: Assertion Failed". */
  message: string | null;
  /** A failure's stack trace, innermost frame first: "Class.FooTest.bar: line 3, column 1". */
  stackTrace: string | null;
  /** Set when the method hit an unsupported feature; outcome is then Fail. */
  notImplemented?: string;
  /** The method saw the org's data (@IsTest(SeeAllData=true)): the seed records, if any. */
  seeAllData?: true;
  ms?: number;
  debug?: DebugLine[];
  /** A census run only (docs/explanation/design/tests.md): every Gap the method ran past. Such a method is a failure, never a pass. */
  census?: CensusHit[];
}

/** A test class's run: every test method, in name order. */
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
  /**
   * Loads a class from .cls source. Throws ApexSyntaxError on parse errors.
   * A class under a namespace also answers to "ns.Name"; under a managed
   * package's namespace it is a fake for the package stub of that name (docs/explanation/design/project.md).
   * `apiVersion` is the class's own; a method the platform removed after it still compiles there.
   */
  loadClass(source: string, file?: string, namespace?: string, apiVersion?: number | null): void;
  /**
   * Loads a trigger from .trigger source. Throws ApexSyntaxError on parse
   * errors. Triggers run in the order loaded; one of the same name replaces it.
   */
  loadTrigger(source: string, file?: string, apiVersion?: number | null): void;
  runAnonymous(source: string, file?: string): RunResult;
  /**
   * Runs a loaded test class's test methods, or only those named: each in a
   * transaction of its own, after the class's @TestSetup (docs/explanation/design/tests.md).
   * Throws if the class is not loaded or is not a test class.
   */
  runTests(className: string, methods?: string[]): TestRun;
  /** The first compile error of the loaded classes and triggers, or null. */
  compileProblem(): LoadedProblem | null;
  /** A transaction of a live org over the states an earlier one left, or over the seed data, counting Ids in `ids`, as `user` when not the run's own (docs/explanation/design/preview.md). */
  transaction(states?: CarriedStates, ids?: Map<string, number>, user?: UserSettings): Transaction;
}

export interface LoadedProblem {
  message: string;
  file: string;
  line: number;
}

/** A describe a run reaches: one of a standard object the schema lacks is a Gap naming it, whatever the code does with it. */
function reached<D extends { name: string; missingFromStandard?: true } | undefined>(describe: D): D {
  if (describe?.missingFromStandard) throw new NotImplementedError(`${describe.name} is a standard object the standard schema does not have; \`napex check\` lists it as missing`);
  return describe;
}

export interface RuntimeOptions {
  plugins: Plugin[];
  /** The org's type names, from its mirror: with them, an unknown type name is a compile error (docs/explanation/design/language.md). */
  orgTypes?: OrgSchema;
  /**
   * The org's existing records, from the user's seed files (docs/explanation/design/data.md).
   * Anonymous Apex sees them; a test method only with @IsTest(SeeAllData=true).
   */
  orgData?: readonly SeedRecord[];
  /**
   * The org's setup records (docs/explanation/design/project.md): OrgWideEmailAddress, EmailTemplate.
   * Every run sees them, test methods without SeeAllData too. A seed record
   * with the same Id replaces one.
   */
  setupData?: readonly SeedRecord[];
  /** The running user's time zone and locale; GMT and en_US when not given. */
  user?: UserSettings;
  /** The project's custom labels by lowercase name; `Label.X` is a gap without them. */
  labels?: ReadonlyMap<string, string>;
  /** The project's feature parameters by lowercase name: FeatureManagement reads and sets them. */
  featureParameters?: ReadonlyMap<string, FeatureParameter>;
  /** The project's own Visualforce pages by lowercase name: `Page.<name>` knows them. */
  pages?: ReadonlySet<string>;
  /** The project's active flows by lowercase API name; the order of execution runs them on a save (spec #52). Without them a save an active flow runs on stops with a Gap. */
  flows?: ReadonlyMap<string, FlowDefinition>;
  /** Told what the user should hear about a run that is neither its result nor a gap: a rule of the org that did not run (docs/explanation/design/project.md). The same message may come more than once. */
  warn?: (message: string) => void;
  /**
   * The kept checks of loaded classes, shared by the runtimes a session makes one after another from the
   * same project, mirror and plugins: a class most test classes reach is then checked once, not once each.
   */
  checkCache?: CheckCache;
  /** A gap census run (docs/explanation/design/tests.md): each test method goes on past the Gaps it meets with assumed values, and reports them. */
  census?: boolean;
  /** A coverage run (docs/explanation/design/coverage.md): runTests gives the lines its tests hit. Ignored in a census run, whose lines prove nothing. */
  coverage?: boolean;
}

/** A runtime of its own: `runtimeFactory` for a caller that makes one. */
export const createRuntime = (options: RuntimeOptions): Runtime => runtimeFactory(options)(options.warn);

/**
 * Makes runtimes over the same plugins, schema and data. Each starts from nothing; they share what does not change with
 * a run: the native registry, the model of each class source, and what has been worked out about the classes (docs/explanation/design/language.md).
 */
export function runtimeFactory(options: Omit<RuntimeOptions, 'warn'>): (warn?: (message: string) => void) => Runtime {
  const { orgTypes, setupData = [], user, labels, pages, featureParameters } = options;
  const flowRunner = options.flows && new FlowRunner(options.flows);
  /** The records a run sees: the setup records, and the seed's when it sees the org's data. */
  const merged = new WeakMap<readonly SeedRecord[], readonly SeedRecord[]>();
  const visible = (seed: readonly SeedRecord[]): readonly SeedRecord[] => {
    if (!setupData.length) return seed;
    // The list itself when nothing is added to it: the record store keeps the stored form of a list it has seen.
    if (!seed.length) return setupData;
    // One merged list per seed list, so every run of the seed shares the seed layer built from it.
    let list = merged.get(seed);
    if (!list) {
      const ids = new Set(seed.map((r) => r.id));
      merged.set(seed, (list = [...setupData.filter((r) => !ids.has(r.id)), ...seed]));
    }
    return list;
  };
  const orgData = visible(options.orgData ?? []);
  const existingIds = new Set((options.orgData ?? []).map((r) => r.id.slice(0, 15)));
  /** The schema as running code reaches it: the checker's, with the describes of missing standard objects refused. */
  const schema: OrgSchema | undefined = orgTypes && {
    ...orgTypes,
    sobject: (name, opts) => (opts?.describing ? orgTypes.sobject(name) : reached(orgTypes.sobject(name))),
  };
  const natives = new NativeRegistry();
  for (const p of options.plugins) natives.use(p);
  if (flowRunner) natives.use(flowRunner.interviewTypes());
  const flowNames = options.flows && new Set(options.flows.keys());
  const worlds = new Worlds(natives);
  /** The classes of each source loaded, by what else decides them. */
  const built = new Map<string, { source: string; made: [string, UserClass][] }>();
  const classesOf = (source: string, file: string | undefined, namespace: string | undefined, apiVersion: number | null | undefined): [string, UserClass][] => {
    const key = `${file}\0${namespace}\0${apiVersion}`;
    const held = built.get(key);
    if (held?.source === source) return held.made;
    const made = allClasses(buildClass(parseClass(source, file), undefined, apiVersion, namespace));
    built.set(key, { source, made });
    return made;
  };
  const shared: Shared = { options, orgTypes, user, labels, pages, featureParameters, flowRunner, visible, orgData, existingIds, schema, natives, flowNames, worlds, classesOf };
  return (warn) => newRuntime(shared, warn);
}

/** What the runtimes of one factory share. */
interface Shared extends Pick<RuntimeOptions, 'orgTypes' | 'user' | 'labels' | 'pages' | 'featureParameters'> {
  options: Omit<RuntimeOptions, 'warn'>;
  flowRunner: FlowRunner | undefined;
  visible(seed: readonly SeedRecord[]): readonly SeedRecord[];
  orgData: readonly SeedRecord[];
  existingIds: ReadonlySet<string>;
  schema: OrgSchema | undefined;
  natives: NativeRegistry;
  flowNames: ReadonlySet<string> | undefined;
  worlds: Worlds;
  classesOf(source: string, file: string | undefined, namespace: string | undefined, apiVersion: number | null | undefined): [string, UserClass][];
}

function newRuntime(shared: Shared, warn: ((message: string) => void) | undefined): Runtime {
  const { options, orgTypes, user, labels, pages, featureParameters, flowRunner, visible, orgData, existingIds, schema, natives, flowNames, worlds, classesOf } = shared;
  const census = options.census ? new Census() : undefined;
  const classes = new Map<string, UserClass>();
  const triggers: LoadedTrigger[] = [];
  // Loaded classes are checked once per set of classes, not per script.
  let loadedCheck: { problem: string | null; at: LoadedProblem | null; types: StaticTypes; choices: Choices; world: World } | undefined;

  // Loaded classes compiled in the org (they were deployed); a problem there is a checker bug, reported loudly.
  const checkLoaded = () => {
    if (!loadedCheck) {
      linkStubs(classes, (q) => natives.qualifiedName(q));
      const loaded = new Checker(classes, natives, { orgTypes, labels, flows: flowNames, cache: options.checkCache }).checkLoaded();
      for (const t of triggers) loaded.problems.push(...new Checker(classes, natives, { types: loaded.types, choices: loaded.choices, orgTypes, labels, flows: flowNames }).checkTrigger(t).problems);
      const [p] = loaded.problems;
      loadedCheck = { problem: p ? `${p.message} (${p.loc.file}:${p.loc.line})` : null, at: p ? { message: p.message, file: p.loc.file, line: p.loc.line } : null, types: loaded.types, choices: loaded.choices, world: worlds.over(classes) };
    }
    return loadedCheck;
  };

  return {
    loadClass(source, file, namespace, apiVersion) {
      for (const [key, cls] of classesOf(source, file, namespace, apiVersion)) {
        if (!namespace || !classes.has(key)) classes.set(key, cls);
        if (namespace) classes.set(`${namespace}.${key}`.toLowerCase(), cls);
      }
      loadedCheck = undefined;
    },

    loadTrigger(source, file, apiVersion) {
      const t: LoadedTrigger = { ...parseTrigger(source, file), apiVersion };
      const at = triggers.findIndex((x) => x.name.toLowerCase() === t.name.toLowerCase());
      if (at >= 0) triggers[at] = t;
      else triggers.push(t);
      loadedCheck = undefined;
    },

    compileProblem: () => checkLoaded().at,

    transaction(states, ids = new Map(), as = user) {
      const loaded = checkLoaded();
      const interp = new Interpreter(natives, classes, { types: loaded.types, choices: loaded.choices, world: loaded.world, schema, orgData, existingIds, liveIds: ids, triggers, user: as, labels, featureParameters, pages, flowRunner, warn });
      return transaction(interp, states);
    },

    runAnonymous(source, file = '<anonymous>') {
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
      const checked = new Checker(classes, natives, { types: loaded.types, choices: loaded.choices, orgTypes, labels, flows: flowNames }).checkAnonymous(unit);
      const [problem] = checked.problems;
      if (problem) return { ...result, compiled: false, compileProblem: problem.message };
      const interp = new Interpreter(natives, classes, { types: checked.types, choices: checked.choices, world: loaded.world, schema, orgData, existingIds, triggers, user, labels, featureParameters, pages, flowRunner, warn });
      try {
        interp.runAnonymous(unit);
      } catch (err) {
        if (err instanceof ApexException) result.exception = { type: err.type, message: err.message, line: err.loc?.line ?? null };
        else if (err instanceof NotImplementedError) result.notImplemented = err.message;
        else if (err instanceof RangeError && /call stack/i.test(err.message)) {
          // Apex allows 1,000 nested calls; a tree-walker needs ~2 MB of JS stack for that.
          result.notImplemented = 'not implemented: Apex call depth beyond the JS stack (run Node with --stack-size=4000)';
        } else throw err;
      }
      result.debug = interp.debugLog;
      return result;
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
      // A superclass's test and setup methods: not run yet, so say so rather than run part of the class.
      const inherited = cls.decl.extends ? `not implemented: a test class that extends another (${cls.name} extends ${cls.decl.extends.name})` : null;
      const seeAllData = (anns: Annotation[]) => anns.find((a) => a.name.toLowerCase() === 'istest')?.params.seealldata?.toLowerCase() === 'true';
      // Hits are this call's own: @TestSetup, every method and its jobs add to them.
      const hits = options.coverage && !census ? new Hits() : undefined;
      const newInterpreter = (data: readonly SeedRecord[] = []) => new Interpreter(natives, classes, { types: loaded.types, choices: loaded.choices, world: loaded.world, schema, orgData: visible(data), existingIds, test: true, triggers, user, labels, featureParameters, pages, flowRunner, census, hits, warn });

      // @TestSetup runs once; each test method starts from a copy of what it left (docs/explanation/design/tests.md).
      let setup: { states: ReturnType<Interpreter['carriedStates']> } | { failure: Omit<TestMethodResult, 'name' | 'ms'> } | undefined;
      // A census run: what @TestSetup ran past counts for every method, as it ran for each.
      let setupHits: CensusHit[] = [];
      if (setups.length && tests.length) {
        census?.take();
        const interp = newInterpreter();
        const outcome = runEntry(interp, () => {
          setups.forEach((m) => interp.runEntry(cls, m));
          interp.runQueuedJobs();
        });
        setup = outcome.outcome === 'Pass' ? { states: interp.carriedStates() } : { failure: outcome };
        setupHits = (census?.take() ?? []).map((h) => ({ ...h, at: `@TestSetup ${h.at}` }));
      }

      for (const m of tests) {
        census?.take();
        const start = performance.now();
        let result: Omit<TestMethodResult, 'name' | 'ms'>;
        const seesData = seeAllData(cls.decl.annotations) || seeAllData(m.annotations);
        if (inherited) {
          result = { outcome: 'Fail', message: null, stackTrace: null, notImplemented: inherited };
        } else if (seesData && setups.length) {
          // The org refuses to compile this; its message is not recorded yet.
          const feature = 'not implemented: SeeAllData=true in a class with @TestSetup (the org does not allow it)';
          result = { outcome: 'Fail', message: null, stackTrace: null, notImplemented: feature };
        } else if (setup && 'failure' in setup) {
          result = { ...setup.failure, debug: [...(setup.failure.debug ?? [])] };
        } else {
          const interp = newInterpreter(seesData ? (options.orgData ?? []) : []);
          if (setup) interp.seedStates(setup.states);
          // Async jobs not run by Test.stopTest run when the method ends (docs/explanation/design/tests.md).
          result = runEntry(interp, () => {
            interp.runEntry(cls, m);
            interp.runQueuedJobs();
          });
        }
        if (census) result = withCensus(result, [...setupHits, ...census.take()]);
        run.methods.push({ name: m.name, ...result, ...(seesData ? { seeAllData: true as const } : {}), ms: performance.now() - start });
      }
      if (hits) run.coverage = hits.byFile();
      return run;
    },
  };
}

function hasAnnotation(annotations: Annotation[], name: string): boolean {
  return annotations.some((a) => a.name.toLowerCase() === name);
}

/** Runs one transaction of a test run; an uncaught exception is the test's failure. */
function runEntry(interp: Interpreter, fn: () => void): Omit<TestMethodResult, 'name' | 'ms'> {
  const gap = (feature: string) => ({ outcome: 'Fail' as const, message: null, stackTrace: null, notImplemented: feature, debug: interp.debugLog });
  try {
    fn();
    return { outcome: 'Pass', message: null, stackTrace: null, debug: interp.debugLog };
  } catch (err) {
    try {
      if (err instanceof ApexException) return { outcome: 'Fail', ...interp.testFailure(err), debug: interp.debugLog };
      throw err;
    } catch (e) {
      if (e instanceof NotImplementedError) return gap(e.message);
      // Apex allows 1,000 nested calls; a tree-walker needs ~2 MB of JS stack for that.
      if (e instanceof RangeError && /call stack/i.test(e.message)) return gap('not implemented: Apex call depth beyond the JS stack (run Node with --stack-size=4000)');
      // A census run goes on with assumed values, which can end in a loop or an error the real run never meets (docs/explanation/design/tests.md).
      if (interp.census && e instanceof CensusAbort) return gap(`not implemented: ${e.message}`);
      if (interp.census && e instanceof Error) return gap(`not implemented: census crash: ${e.constructor.name}: ${e.message.split('\n')[0]}`);
      throw e;
    }
  }
}
