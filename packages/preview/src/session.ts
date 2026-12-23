// What a running preview holds: the opened project, the live org, the log, the current compile problems, and what a change to the source does to them.

import { existsSync, readFileSync } from 'node:fs';
import { extname, sep } from 'node:path';
import { answersAdapter, type ApexCall, type CompileCheck, type OpenedProject } from '@napex/project';
import { ApexSyntaxError, parseTrigger, parseTypeDecl } from '@napex/parser';
import { answer, mockedOutcome, type Answer, type CallRequest, type PageRef } from './answers.ts';
import { mockFor, scenarioOf, type Scenario } from './scenario.ts';
import { statesProblem, unimported } from './statecheck.ts';
import { readStates } from './states.ts';
import { codeFrame, type CompileProblem } from './compile.ts';
import { findComponents, type Component } from './components.ts';
import { factsOf, type Facts } from './facts.ts';
import { builtInCalls, classOf, loadsOf, type Loads } from './graph.ts';
import { previewLog, type Logged, type PreviewLog } from './log.ts';
import { moduleServer, type Modules } from './modules.ts';
import type { Caller, ChosenUser, PreviewOrg, RunningApex } from './org.ts';
import type { Change } from './watch.ts';

/** A compile problem as the pages get it: the components that load the broken file, which are the ones to show it over. */
export type ShownProblem = CompileProblem & { loadedBy: string[] };

/** What the open pages are told. */
export type Push =
  | { type: 'log'; entry: Logged }
  | { type: 'problems'; problems: ShownProblem[] }
  /** Swap a template or stylesheet in place. */
  | { type: 'hot'; kind: 'template' | 'style'; from: string; to: string }
  /** Start the component again, with the same properties. */
  | { type: 'restart' }
  /** Fetch the wires again. */
  | { type: 'wires' }
  /** State files changed: the pages of these components read their state again. */
  | { type: 'states'; components: string[] }
  /** Apex that is taking long, or null when none is any more. */
  | { type: 'running'; running: RunningApex | null };

export interface SessionOptions {
  open: () => OpenedProject;
  org: PreviewOrg;
  cacheDir: string;
  push(message: Push): void;
  onEntry?(entry: Logged): void;
}

export interface Session {
  readonly project: OpenedProject;
  readonly roots: string[];
  components(): Map<string, Component>;
  facts(): Facts;
  modules: Modules;
  log: PreviewLog;
  org: PreviewOrg;
  problems(): ShownProblem[];
  /** Compiles a component, what it loads and the Apex it imports: what is wrong with them, before a page is open. */
  check(name: string, mocked?: string[]): Promise<CompileProblem[]>;
  /** What a component imports that can be mocked: `Class.method` of Apex, and the adapters that are Gaps. */
  imported(name: string): string[];
  /** The warnings of mocks in a component's states that nothing calls. */
  unimported(name: string): string[];
  /** Where drafts of unsaved mocks and compiled modules are kept. */
  readonly cacheDir: string;
  call(request: CallRequest): Promise<Answer>;
  /** Who a page calls as. Remembered until the code or the data changes, so a page does not wait behind running Apex. */
  userFor(as: Caller): Promise<ChosenUser>;
  reset(): Promise<void>;
  changed(changes: Change[]): void;
  /** State files of these components were saved, by hand or from the panel. */
  statesChanged(components: string[]): void;
  dispose(): void;
}

/** The functions of `lightning/ui*Api` and GraphQL that never ask the server, so there is nothing to mock (client/adapters.js). */
const IN_THE_BROWSER = /^(getFieldValue|getFieldDisplayValue|gql|getRecordNotifyChange|notifyRecordUpdateAvailable|generateRecordInputForCreate|generateRecordInputForUpdate|createRecordInputFilteredByEditedFields)$/;

/** How long after a call its async jobs run. */
const JOB_DELAY = 150;

export function previewSession({ open, org, cacheDir, push, onEntry }: SessionOptions): Session {
  let project = open();
  const roots = project.sources.map((s) => s.tree.root);
  let components: Map<string, Component> | undefined;
  let facts: Facts | undefined;
  let jobs: NodeJS.Timeout | undefined;
  let closed = false;
  const problems = new Map<string, CompileProblem>();
  const loads = new Map<string, Loads>();

  const log = previewLog((entry) => {
    push({ type: 'log', entry });
    onEntry?.(entry);
  });
  const listComponents = () => (components ??= findComponents(roots));
  const projectFacts = () => (facts ??= factsOf(project));
  const loadsFor = (name: string): Loads => {
    let held = loads.get(name);
    if (!held) loads.set(name, (held = loadsOf(name, listComponents())));
    return held;
  };
  const shown = (): ShownProblem[] => {
    const all = [...listComponents().values()];
    return [...problems.values()].map((problem) => {
      const bundle = all.find((c) => problem.file.startsWith(c.dir + sep))?.name;
      return { ...problem, loadedBy: bundle ? all.filter((c) => loadsFor(c.name).bundles.has(bundle)).map((c) => c.name) : [] };
    });
  };
  const tellProblems = () => push({ type: 'problems', problems: shown() });
  const broken = (problem: CompileProblem) => {
    const held = problems.get(problem.file);
    if (held?.message === problem.message && held.line === problem.line) return;
    problems.set(problem.file, problem);
    log.add({ type: 'compile', ...problem });
    tellProblems();
  };
  const modules = moduleServer({ components: listComponents, facts: projectFacts, cacheDir, broken });

  /** Runs the queued jobs a moment from now, if any wait. */
  const later = (delay = JOB_DELAY) => {
    if (!closed && org.pendingJobs) jobs ??= setTimeout(runJobs, delay);
  };
  async function runJobs(): Promise<void> {
    jobs = undefined;
    for (const job of await org.runJobs()) log.add({ type: 'job', ...job });
    later();
  }

  org.listen({
    running(running) {
      push({ type: 'running', running: running ?? null });
      if (running) log.add({ type: 'running', run: running.run, message: `${running.what} is still running. Stop ends it and keeps the data from before it; it stops by itself after 60 seconds.` });
    },
    lost(message) {
      log.add({ type: 'reload', message });
      push({ type: 'wires' });
    },
    jobs(reports) {
      for (const job of reports) log.add({ type: 'job', ...job });
    },
  });

  const imported = (name: string): string[] => {
    const { apex, imports } = loadsFor(name);
    // What `adapters.js` answers itself, and what something provides, is no Gap.
    const adapters = [...imports].filter((id) => {
      const [namespace, module = '', member = ''] = id.split(/[/.]/);
      return (member || /Api$|^graphql$/.test(module)) && !IN_THE_BROWSER.test(member) && modules.isStandIn(`${namespace}/${module}`);
    });
    return [...apex, ...adapters].sort();
  };

  const uncalled = (name: string): string[] => unimported(name, readStates(project.base, name), imported(name), builtInCalls(loadsFor(name).bundles, listComponents()));

  const pageOf =({ component, search }: PageRef): Scenario => scenarioOf({ base: project.base, cacheDir }, component, new URLSearchParams(search));

  /** A mock of the page answers, or else the org as the page's user. */
  async function answerTo(request: CallRequest, name: string): Promise<Answer> {
    const page = request.page && pageOf(request.page);
    // A state or unsaved mocks that cannot be read must not run the real Apex in their place.
    if (page?.problem && (page.draftGone || (new URLSearchParams(request.page!.search).has('state') && !page.state))) return answer({ kind: 'problem', message: page.problem.message });
    const mock = page && mockFor(page.mocks, name);
    const outcome = mock && mockedOutcome(mock);
    let report: Answer;
    if (outcome) report = { ...answer(outcome), mocked: true };
    else if (request.adapter && !answersAdapter(request.adapter)) return answer({ kind: 'unmocked' });
    else {
      const as = { user: page?.user, calloutMock: page?.calloutMock };
      try {
        const call = (): ApexCall => ({ className: request.className!, method: request.method!, args: request.args, wire: request.wire });
        report = request.adapter ? await org.uiCall({ adapter: request.adapter, args: request.args }, as) : await org.call(call(), as);
      } catch (err) {
        report = answer({ kind: 'problem', message: (err as Error).message });
      }
    }
    return mock?.delay ? { ...report, delay: mock.delay } : report;
  }

  /**
   * A problem of the Apex that a call or a check reported, with the lines it points at. It is logged once a save, like
   * a compile error. The page shows it only when a call of its own hits it, as another component's Apex is not its fault.
   */
  const told = new Set<string>();
  const apexProblem = ({ message, file, line }: CompileCheck): CompileProblem => {
    let code;
    try {
      code = file && line ? codeFrame(readFileSync(file, 'utf8'), line) : undefined;
    } catch {
      code = undefined;
    }
    const problem = { file: file ?? '', line, message, ...(code && { code }) };
    const key = `${file}:${line}:${message}`;
    if (!told.has(key)) log.add({ type: 'compile', ...problem });
    told.add(key);
    return problem;
  };

  /** The syntax error of an Apex file, so a broken save is told at once and not at the next call. */
  const syntaxOf = (file: string): CompileProblem | undefined => {
    let source = '';
    try {
      source = readFileSync(file, 'utf8');
      (file.endsWith('.trigger') ? parseTrigger : parseTypeDecl)(source, file);
      return undefined;
    } catch (err) {
      if (!(err instanceof ApexSyntaxError)) return undefined;
      const { line, col: column, message } = err.errors[0]!;
      return { file, line, column, message, code: codeFrame(source, line, column) };
    }
  };

  const isApex = (file: string) => /\.(cls|trigger)$/.test(file);
  const problemOf = (file: string) => (isApex(file) ? syntaxOf(file) : modules.check(file));

  /** A save elsewhere may have mended a file (the module it imports now exists), or removed it. */
  const recheck = (saved: Set<string>) => {
    for (const file of [...problems.keys()]) {
      if (saved.has(file)) continue;
      const now = existsSync(file) ? problemOf(file) : undefined;
      if (now) broken(now);
      else problems.delete(file);
    }
  };

  const users = new Map<string, Promise<ChosenUser>>();
  const userFor = (as: Caller): Promise<ChosenUser> => {
    const key = JSON.stringify([as.user ?? null, as.calloutMock ?? null]);
    let held = users.get(key);
    if (!held) users.set(key, (held = org.userFor(as)));
    return held;
  };

  /** `metadata`: more than Apex changed, so the project is opened again for what the modules are made from. */
  function reload(metadata: boolean): void {
    try {
      if (metadata) {
        project = open();
        facts = undefined;
      }
    } catch (err) {
      log.add({ type: 'compile', file: project.base, message: (err as Error).message });
    }
    // What runs now is the old code, and may be why it was edited.
    if (org.running) org.stop(org.running.run, 'stopped because the code changed');
    // A reload first runs the queued jobs on the old code; their reports wait for this.
    users.clear();
    void org.reload().then(() => later(0));
  }

  /** What one batch of saves does: which files are broken now, and what the pages must do about the rest. */
  function apply(changes: Change[]): void {
    let restart = false;
    let apex = false;
    let other = false;
    const hot: Push[] = [];
    const inBundle = (file: string) => file.split(sep).includes('lwc');
    components = undefined;
    loads.clear();
    for (const { file, kind } of changes) {
      const extension = extname(file);
      // A save clears what was wrong with the file; it is found again below if it still is.
      problems.delete(file);
      try {
        const problem = kind === 'removed' ? undefined : problemOf(file);
        if (inBundle(file)) {
          if (problem) broken(problem);
          if (kind !== 'changed' || file.endsWith('.xml')) restart = true;
          else if (!problem) {
            const urls = modules.bump(file);
            if (urls && (extension === '.html' || extension === '.css')) hot.push({ type: 'hot', kind: extension === '.html' ? 'template' : 'style', ...urls });
            else restart = true;
          }
        } else if (isApex(file)) {
          apex = true;
          if (problem) broken(problem);
        } else {
          other = true;
          // What a module was generated from: a restart imports it again.
          if (/staticresources|\.labels|messageChannels|customPermissions|permissionsets/.test(file)) restart = true;
        }
      } catch (err) {
        broken({ file, message: (err as Error).message });
      }
    }
    told.clear();
    recheck(new Set(changes.map((c) => c.file)));
    const names = changes.map((c) => c.file.split(sep).pop()).join(', ');
    if (apex || other) {
      reload(other);
      log.add({ type: 'reload', message: `reloaded after ${names}` });
    } else if (restart || hot.length) log.add({ type: 'reload', message: `${restart ? 'restarted' : 'updated'} after ${names}` });
    tellProblems();
    if (restart) push({ type: 'restart' });
    else {
      for (const message of hot) push(message);
      if (apex || other) push({ type: 'wires' });
    }
  }

  return {
    get project() {
      return project;
    },
    roots,
    components: listComponents,
    facts: projectFacts,
    modules,
    log,
    org,
    problems: shown,
    imported,
    unimported: (name) => (listComponents().has(name) ? uncalled(name) : []),
    userFor,
    cacheDir,
    async check(name, mocked = []) {
      await modules.ready;
      const { bundles, apex } = loadsFor(name);
      const answered = new Set(mocked.map((id) => id.toLowerCase()));
      const found: CompileProblem[] = [];
      for (const bundle of bundles) {
        const component = listComponents().get(bundle);
        if (!component) continue;
        for (const problem of modules.checkBundle(component.dir)) {
          broken(problem);
          found.push(problem);
        }
      }
      // A class whose every imported method is mocked need not exist yet.
      const unmocked = [...apex].filter((method) => !answered.has(method.toLowerCase()));
      for (const className of new Set(unmocked.map(classOf))) {
        const problem = await org.check(className);
        if (problem) found.push(apexProblem(problem));
      }
      return found;
    },
    async call(request) {
      const name = request.adapter ?? `${request.className}.${request.method}`;
      const report = await answerTo(request, name);
      const { outcome } = report;
      // An adapter nothing mocks is the page's Gap to report.
      if (outcome.kind === 'unmocked') return report;
      log.add({ type: 'call', method: name, args: request.args, wire: request.wire, ...report });
      later();
      if (outcome.kind !== 'problem' || !outcome.file) return report;
      const { code } = apexProblem(outcome);
      return { ...report, outcome: { ...outcome, ...(code && { code }) } };
    },
    async reset() {
      clearTimeout(jobs);
      jobs = undefined;
      if (org.running) org.stop(org.running.run, 'stopped by a reset of the data');
      await org.reset();
      users.clear();
      log.add({ type: 'reload', message: 'data reset to the seed data' });
      push({ type: 'restart' });
    },
    changed(changes) {
      // No save may end the server.
      try {
        apply(changes);
      } catch (err) {
        log.add({ type: 'console', level: 'error', message: `preview server, after a save: ${(err as Error).message}` });
      }
    },
    statesChanged(names) {
      for (const name of names) {
        const broken = statesProblem(project.base, name);
        if (broken) log.add({ type: 'compile', ...broken });
        else {
          log.add({ type: 'reload', message: `preview states of ${name} read again` });
          for (const warning of uncalled(name)) log.add({ type: 'console', level: 'warn', message: warning });
        }
      }
      push({ type: 'states', components: names });
    },
    dispose() {
      closed = true;
      clearTimeout(jobs);
    },
  };
}
