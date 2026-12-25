// Opening a live org (the contract is live-org.ts): the project loaded and compiled, who calls run as, and what each request runs (docs/explanation/design/preview.md).

import { integer, string, type NativeContext, type SeedRecord, type Value } from '@napex/apex-model';
import type { Runtime, Transaction } from '@napex/apex-interpreter';
import { toAuraJson } from '@napex/apex-classes';
import { orgRun } from '@napex/apex-classes/apex-host';
import { answersAdapter, uiApi, type UiApi } from '@napex/lightning-data';
import { answerCall, classNamed } from './live-call.ts';
import { JOBS_AT_ONCE, liveJobs } from './live-jobs.ts';
import { failureOf, lookupProblem, notStarted, problemOf, reporter, type Ran } from './live-outcome.ts';
import type { CallOutcome, JobReport, LiveOrg, PreviewUser, UserChoice } from './live-org.ts';
import { calloutMockClasses, type CalloutMock } from './live-mock.ts';
import { liveTransactions, type Answer } from './live-transactions.ts';
import { chooseIn, choicesIn, previewUserIn, withUserAudit, type ChosenUser, type MadeUpUsers } from './live-user.ts';
import type { OpenedProject } from '../open/index.ts';
import { assembleRun, type ProjectRun } from '../run/index.ts';
import { keepSetupIds } from './live-setup-ids.ts';

interface Loaded {
  project: OpenedProject;
  run: ProjectRun;
  runtimes: Map<string, Runtime>;
  mocks?: string[];
  ui?: UiApi;
}

export function openLiveOrg(open: () => OpenedProject, options: { seed: (project: OpenedProject) => readonly SeedRecord[] }): LiveOrg {
  let loaded: Loaded | undefined;
  let broken: CallOutcome | undefined;
  const setupIds = new Map<string, string>();
  let ran: JobReport[] = [];
  let choice: UserChoice | undefined;
  const madeUp: MadeUpUsers = new Map();
  let mock: string | undefined;
  const { warn, report } = reporter();
  const transactions = liveTransactions(warn);
  const jobs = liveJobs(transactions, report);

  const load = (): void => {
    try {
      const project = keepSetupIds(withUserAudit(open()), setupIds);
      const run = assembleRun(project, { seed: options.seed(project) });
      loaded = { project, run, runtimes: new Map() };
      broken = undefined;
    } catch (err) {
      loaded = undefined;
      broken = problemOf(err);
    }
  };

  const compiled = (at: Loaded, key: string, names: readonly string[]): Runtime => {
    let runtime = at.runtimes.get(key);
    if (!runtime) at.runtimes.set(key, (runtime = at.run.forScript(names.join(' '), warn)));
    return runtime;
  };

  const bare = (at: Loaded): Runtime => compiled(at, '', []);

  const reaching = (at: Loaded, classes: readonly string[]): Runtime => {
    const types = [...transactions.cachedTypes, ...(mock ? [mock] : [])];
    return compiled(at, [...classes, '|', ...types].join(' ').toLowerCase(), [...classes, ...types]);
  };

  const runtimeFor = (at: Loaded, className: string): Runtime => reaching(at, [className]);

  const triggered = (at: Loaded): Runtime => reaching(at, []);

  const reading = <T>(at: Loaded, look: (ctx: NativeContext) => T, user?: ChosenUser): T => transactions.read(bare(at), { user }, look);

  const chosen = (at: Loaded): ChosenUser | { refused: string } | undefined => {
    const wanted = choice;
    return wanted && reading(at, (ctx) => chooseIn(ctx, wanted, madeUp));
  };

  const mocksOf = (at: Loaded): string[] => (at.mocks ??= calloutMockClasses(at.project));
  const mockNamed = (at: Loaded, name: string): string | undefined => mocksOf(at).find((m) => m.toLowerCase() === name.toLowerCase());

  const chosenMock = (at: Loaded): CalloutMock | undefined => {
    if (!mock) return undefined;
    const className = mockNamed(at, mock);
    return className ? { className } : { missing: `the callout mock ${mock} is no longer a class of the project that can answer; name another with --callout-mock <Class>` };
  };

  const run = (at: Loaded, runtime: Runtime, work: (tx: Transaction) => Answer): Ran => {
    const compile = runtime.compileProblem();
    if (compile) return notStarted({ kind: 'problem', ...compile });
    const user = chosen(at);
    if (user && 'refused' in user) return notStarted({ kind: 'problem', message: `the chosen user cannot be used (${user.refused}): choose another` });
    return transactions.run(runtime, { user, mock: chosenMock(at) }, work);
  };

  const unknownUser = (): PreviewUser => ({ id: '', username: choice && 'username' in choice ? choice.username : '', name: 'not in the project', profile: choice && 'profile' in choice ? choice.profile : '', customPermissions: [], userPermissions: [] });

  const recordsOf = (ctx: NativeContext, sobject: string, search: string | undefined, limit: number): { id: string; name: string }[] => {
    const describe = ctx.sobject(sobject);
    if (!describe) return [];
    const name = describe.fields.find((f) => f.nameField)?.name;
    const binds = new Map<string, Value>([['rows', integer(Math.max(0, Math.trunc(limit)))]]);
    if (search) binds.set('pattern', string(`%${search.replace(/[\\%_]/g, '\\$&')}%`));
    const query = `SELECT Id${name ? `, ${name}` : ''} FROM ${describe.name}${name && search ? ` WHERE ${name} LIKE :pattern` : ''}${name ? ` ORDER BY ${name}` : ''} LIMIT :rows`;
    return (toAuraJson(ctx, ctx.query(query, binds)) as { [field: string]: string }[]).map((row) => ({ id: row.Id!, name: (name && row[name]) || row.Id! }));
  };

  const unloaded = (): string => (broken && 'message' in broken ? broken.message : 'the project does not load');

  load();

  return {
    call(call) {
      return report(() => {
        if (!loaded) return notStarted(broken!);
        const className = classNamed(loaded.project, call.className);
        if (!className) return notStarted({ kind: 'problem', message: `no class ${call.className} in the project` });
        return run(loaded, runtimeFor(loaded, className), (tx) => answerCall(tx, className, call, warn));
      });
    },
    uiCall(request) {
      return report(() => {
        if (!loaded) return notStarted(broken!);
        if (!answersAdapter(request.adapter)) return notStarted({ kind: 'gap', message: `${request.adapter} is not supported in preview` });
        const ui = (loaded.ui ??= uiApi(loaded.project));
        return run(loaded, ui.writes(request.adapter) ? triggered(loaded) : bare(loaded), (tx) => ui.answer(tx, request, warn));
      });
    },
    runJobs() {
      const reports = [...ran, ...jobs.drain()];
      ran = [];
      return reports;
    },
    get pendingJobs() {
      return transactions.queued > 0 || ran.length > 0;
    },
    onJob: jobs.onJob,
    reload() {
      ran.push(...jobs.drain());
      const left = transactions.queued;
      if (left) ran.at(-1)!.warnings.push(`${left} queued jobs did not run: the code was reloaded ${ran.at(-1)!.outcome.kind === 'stopped' ? 'while a job was stopped' : `after ${JOBS_AT_ONCE} had run`} (the first left: ${transactions.nextJob})`);
      const lost = transactions.reload();
      if (lost) ran.push({ name: 'reload', outcome: lost, debug: [], warnings: ['the records and cache could not be carried over; the preview starts from the seed data'], ms: 0 });
      load();
    },
    reset() {
      transactions.reset();
      ran = [];
    },
    records(sobject, search, limit = 50) {
      if (!loaded) return { records: [], problem: unloaded() };
      try {
        return { records: reading(loaded, (ctx) => recordsOf(ctx, sobject, search, limit)) };
      } catch (err) {
        return { records: [], problem: lookupProblem(err) };
      }
    },
    objectOf(id) {
      if (!loaded) return { problem: unloaded() };
      try {
        const record = reading(loaded, (ctx) => orgRun(ctx).store.records.get(id));
        return record && !record.deleted ? { sobject: record.describe.name } : {};
      } catch (err) {
        return { problem: lookupProblem(err) };
      }
    },
    userChoices() {
      const none = { users: [], profiles: [], permissionSets: [], permissionSetGroups: [], roles: [] };
      if (!loaded) return { ...none, problem: unloaded() };
      try {
        return reading(loaded, (ctx) => choicesIn(ctx, madeUp));
      } catch (err) {
        return { ...none, problem: lookupProblem(err) };
      }
    },
    setUser(next): { user: PreviewUser } | { refused: string } {
      if (next) {
        if (!loaded) return { refused: 'the project does not load' };
        try {
          const user = reading(loaded, (ctx) => chooseIn(ctx, next, madeUp));
          if ('refused' in user) return user;
        } catch (err) {
          return { refused: err instanceof Error ? err.message : String(err) };
        }
      }
      choice = next;
      return { user: this.currentUser() };
    },
    currentUser() {
      try {
        if (!loaded) return unknownUser();
        const { project } = loaded;
        const user = chosen(loaded);
        return user && 'refused' in user ? unknownUser() : reading(loaded, (ctx) => previewUserIn(ctx, project), user);
      } catch {
        return unknownUser();
      }
    },
    setCalloutMock(className) {
      if (!className) return void (mock = undefined);
      const found = loaded && mockNamed(loaded, className);
      if (!found) return { refused: `${className} cannot answer callouts: it is not a class of the project that implements HttpCalloutMock and can be made without arguments` };
      mock = found;
    },
    calloutMocks() {
      return loaded ? mocksOf(loaded) : [];
    },
    check(written) {
      const problem = (outcome: CallOutcome) => (outcome.kind === 'problem' || outcome.kind === 'gap' ? outcome : undefined);
      try {
        if (!loaded) return problem(broken!);
        const className = classNamed(loaded.project, written);
        if (!className) return { message: `no class ${written} in the project` };
        return runtimeFor(loaded, className).compileProblem() ?? undefined;
      } catch (err) {
        return problem(failureOf(err, undefined));
      }
    },
  };
}
