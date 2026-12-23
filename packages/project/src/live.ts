// Opening a live org (the contract is live-org.ts): what is committed between transactions, one call or job in each, and reload and reset (docs/explanation/design/preview.md).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NotImplementedError, integer, string, type SeedRecord, type Value } from '@napex/plugin-api';
import type { CarriedStates, Runtime, Transaction } from '@napex/runtime';
import { adoptRecords, commitFieldHistory, ensureRecords, orgStore, setLiveCalloutMock, settleCache, splitRecords, toAuraJson, type Snapshot } from '@napex/stdlib';
import { callIn, classNamed, uiIn, type CallHost } from './live-call.ts';
import { JOBS_AT_ONCE, jobQueue } from './live-jobs.ts';
import { failureOf, problemOf, reporter } from './live-outcome.ts';
import type { CallOutcome, JobReport, LiveOrg, PreviewUser, UserChoice } from './live-org.ts';
import type { Layouts } from './ui-api/layouts.ts';
import { calloutMockClasses } from './live-mock.ts';
import { chooseIn, choicesIn, previewUserIn, type ChosenUser, type MadeUpUsers } from './live-user.ts';
import type { OpenedProject } from './open.ts';
import { objectOfTrigger } from './reach.ts';
import { assembleRun, type ProjectRun } from './run.ts';
import { keepSetupIds } from './live-setup-ids.ts';

export interface Loaded {
  project: OpenedProject;
  run: ProjectRun;
  /** The namespace of the project's own package, lowercase. */
  namespace: string | undefined;
  /** A runtime with what each called class reaches, by lowercase class name; '' has no code, for reading records. */
  runtimes: Map<string, Runtime>;
  /** The classes that can answer callouts, once asked. */
  mocks?: string[];
  layouts?: Layouts;
}

export function openLiveOrg(open: () => OpenedProject, options: { seed: (project: OpenedProject) => readonly SeedRecord[] }): LiveOrg {
  let loaded: Loaded | undefined;
  let broken: CallOutcome | undefined;
  /** What the last committed transaction left; undefined before the first one, and after a reload until the next. */
  let states: CarriedStates | undefined;
  /** What transactions had changed at the last reload, until a transaction on the new code commits it. */
  let snapshot: Snapshot | undefined;
  /** The Id counters: no rollback rewinds them. */
  const ids = new Map<string, number>();
  /** The setup records' Ids, by what names each record: the same after a reload. */
  const setupIds = new Map<string, string>();
  /** The types Platform Cache holds values of, which a transaction loads to read them. */
  let cached: string[] = [];
  /** Jobs a reload ran, not yet reported. */
  let ran: JobReport[] = [];
  /** The chosen user, undefined for the user of the project flags, and the made-up users' numbers. */
  let choice: UserChoice | undefined;
  const madeUp: MadeUpUsers = new Map();
  /** The class that answers callouts. */
  let mock: string | undefined;
  const { warn, report } = reporter();

  const load = (): void => {
    try {
      const project = keepSetupIds(open(), setupIds);
      const run = assembleRun(project, { seed: options.seed(project) });
      const sfdx = JSON.parse(readFileSync(join(project.base, 'sfdx-project.json'), 'utf8')) as { namespace?: string };
      loaded = { project, run, namespace: sfdx.namespace?.toLowerCase() || undefined, runtimes: new Map() };
      broken = undefined;
    } catch (err) {
      loaded = undefined;
      broken = problemOf(err);
    }
  };

  const bare = (at: Loaded): Runtime => runtimeFor(at, '');

  /** With every trigger of the project, as a save of any object may run one, and what they, the class and the cached types reach. */
  const runtimeFor = (at: Loaded, className: string): Runtime => {
    const types = className ? [...cached, ...(mock ? [mock] : [])] : [];
    const key = [className, ...types].join(' ').toLowerCase();
    let runtime = at.runtimes.get(key);
    if (!runtime) {
      const source = className ? [className, ...at.project.triggers.map(objectOfTrigger), ...types].join(' ') : '';
      at.runtimes.set(key, (runtime = at.run.forScript(source, warn)));
    }
    return runtime;
  };

  /** Puts the records from before a reload into a transaction that starts with none. */
  const adopt = (tx: Transaction): void => {
    if (!snapshot) return;
    for (const warning of adoptRecords(tx.ctx, snapshot)) warn(warning);
  };

  /** A transaction that runs no class, over what is committed. */
  const bareTx = (at: Loaded, user?: ChosenUser): Transaction => {
    const tx = bare(at).transaction(states, ids, user?.settings);
    adopt(tx);
    if (user) ensureRecords(tx.ctx, user.records);
    return tx;
  };

  /** The chosen user as the org's records are now: an edit or a reset can take away what the choice names. */
  const chosen = (at: Loaded): ChosenUser | { refused: string } | undefined => choice && chooseIn(bareTx(at).ctx, choice, madeUp);

  const mocksOf = (at: Loaded): string[] => (at.mocks ??= calloutMockClasses(at.project));
  const mockNamed = (at: Loaded, name: string): string | undefined => mocksOf(at).find((m) => m.toLowerCase() === name.toLowerCase());

  const answerCallouts = (at: Loaded, tx: Transaction, written: string | undefined): void => {
    if (!written) return;
    const found = mockNamed(at, written);
    const missing = `the callout mock ${written} is no longer a class of the project that can answer; name another with --callout-mock <Class>`;
    if (!found) warn(missing);
    setLiveCalloutMock(tx.ctx, () => {
      if (!found) throw new NotImplementedError(missing);
      return tx.ctx.construct({ name: found, args: [] }, []);
    });
  };

  const unknownUser = (): PreviewUser => ({ id: '', username: choice && 'username' in choice ? choice.username : '', name: 'not in the project', profile: choice && 'profile' in choice ? choice.profile : '', customPermissions: [], userPermissions: [] });

  const commit = (tx: Transaction): void => {
    commitFieldHistory(tx.ctx);
    cached = settleCache(tx.ctx);
    states = tx.states();
    snapshot = undefined;
  };

  const jobs = jobQueue({ report, warn, states: () => states, adopt, answerCallouts: (tx, written) => void (loaded && answerCallouts(loaded, tx, written)), commit });

  const host: CallHost = {
    warn,
    runtimeFor,
    bare,
    chosen,
    begin(at, runtime, user, use) {
      const tx = use(runtime.transaction(states, ids, user?.settings));
      adopt(tx);
      if (user) ensureRecords(tx.ctx, user.records);
      answerCallouts(at, tx, mock);
      return tx;
    },
    commit,
    queued: (made) => jobs.add(made, mock),
  };

  const recordsOf = (at: Loaded, sobject: string, search: string | undefined, limit: number): { id: string; name: string }[] => {
    const tx = bare(at).transaction(states, ids);
    adopt(tx);
    const describe = tx.ctx.sobject(sobject);
    if (!describe) return [];
    const name = describe.fields.find((f) => f.nameField)?.name;
    const binds = new Map<string, Value>([['rows', integer(Math.max(0, Math.trunc(limit)))]]);
    if (search) binds.set('pattern', string(`%${search.replace(/[\\%_]/g, '\\$&')}%`));
    const query = `SELECT Id${name ? `, ${name}` : ''} FROM ${describe.name}${name && search ? ` WHERE ${name} LIKE :pattern` : ''}${name ? ` ORDER BY ${name}` : ''} LIMIT :rows`;
    return (toAuraJson(tx.ctx, tx.ctx.query(query, binds)) as { [field: string]: string }[]).map((row) => ({ id: row.Id!, name: (name && row[name]) || row.Id! }));
  };

  load();

  return {
    call(call) {
      return report((use) => (loaded ? callIn(host, loaded, call, use) : broken!));
    },
    uiCall(request) {
      return report((use) => (loaded ? uiIn(host, loaded, request, use) : broken!));
    },
    runJobs() {
      const reports = [...ran, ...jobs.drain()];
      ran = [];
      return reports;
    },
    get pendingJobs() {
      return jobs.length > 0 || ran.length > 0;
    },
    onJob: jobs.onJob,
    reload() {
      // Queued jobs run on the code that queued them, before it goes.
      ran.push(...jobs.drain());
      // A chain that queues itself never ends: what is left cannot run on the new code.
      if (jobs.length) ran.at(-1)!.warnings.push(`${jobs.length} queued jobs did not run: the code was reloaded ${ran.at(-1)!.outcome.kind === 'stopped' ? 'while a job was stopped' : `after ${JOBS_AT_ONCE} had run`} (the first left: ${jobs.first})`);
      jobs.clear();
      try {
        const held = states && splitRecords(states);
        if (held) [snapshot, states] = [held.records, held.rest];
      } catch (err) {
        states = undefined;
        ran.push({ name: 'reload', outcome: failureOf(err, undefined), debug: [], warnings: ['the records and cache could not be carried over; the preview starts from the seed data'], ms: 0 });
      }
      load();
    },
    reset() {
      states = undefined;
      snapshot = undefined;
      ids.clear();
      cached = [];
      jobs.clear();
      ran = [];
    },
    records(sobject, search, limit = 50) {
      // A lookup for the host's pickers: it has no way to report a failure, and a call reports the same one.
      try {
        return loaded ? recordsOf(loaded, sobject, search, limit) : [];
      } catch {
        return [];
      }
    },
    objectOf(id) {
      try {
        if (!loaded) return undefined;
        const tx = bare(loaded).transaction(states, ids);
        adopt(tx);
        const record = orgStore(tx.ctx).records.get(id);
        return record && !record.deleted ? record.describe.name : undefined;
      } catch {
        return undefined;
      }
    },
    userChoices() {
      // Like `records`, a list for the host's pickers, with no way to report a failure.
      try {
        if (loaded) return choicesIn(bareTx(loaded).ctx, madeUp);
      } catch {
        // a call reports it
      }
      return { users: [], profiles: [], permissionSets: [], permissionSetGroups: [], roles: [] };
    },
    setUser(next): { user: PreviewUser } | { refused: string } {
      if (next) {
        if (!loaded) return { refused: 'the project does not load' };
        try {
          const user = chooseIn(bareTx(loaded).ctx, next, madeUp);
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
        const user = chosen(loaded);
        return user && 'refused' in user ? unknownUser() : previewUserIn(bareTx(loaded, user).ctx, loaded.project);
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
        const className = classNamed(loaded, written);
        if (!className) return { message: `no class ${written} in the project` };
        return runtimeFor(loaded, className).compileProblem() ?? undefined;
      } catch (err) {
        return problem(failureOf(err, undefined));
      }
    },
  };
}
