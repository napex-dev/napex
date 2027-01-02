// The state of an org run: each kind made fresh, undone and carried to the next transaction, all in one table (docs/explanation/design/saves.md, cases tests/Tst_RefusedListJobs, Tst_JobsOfRefusedDml, Tst_JobsAfterUndo, Tst_JobsAfterUndoNext, Tst_HttpDml, events/Tst_UndoneEvents, Tst_SavepointOfRefused).

import { MAX_CALLOUTS } from './callouts.ts';
import type { Value } from '@napex/apex-model';
import { carriedValues } from './carried-values.ts';
import { LazyStore } from '../store/held-store.ts';
import type { Counts, JobState, OrgHost, OrgRun, OrgState } from './run-state.ts';
import type { Mark, Snapshot } from '../store/record-store.ts';

interface Undo {
  refuse?(): void;
  rollBack?(): void;
}

export interface Kind<S> {
  fresh(run: OrgRun): S;
  undo: 'stays' | ((state: S, run: OrgRun) => Undo);
  carry: 'fresh' | ((state: S, next: OrgRun) => S);
}

export type Kinds<State> = { [K in keyof State]-?: Kind<State[K]> };

function undoJobs(s: JobState): Undo {
  const { seq } = s;
  const queueables = s.queueableJobs.at(-1)!;
  const scheduled = s.scheduledNames.length;
  const aborted = new Set(s.aborted);
  const drop = () => {
    s.queue = s.queue.filter((job) => job.seq < seq || job.kind === 'future');
    for (const name of s.scheduledNames.splice(scheduled)) s.droppedNames.add(name);
    s.aborted.clear();
    for (const id of aborted) s.aborted.add(id);
  };
  return {
    refuse() {
      drop();
      s.queueableJobs[s.queueableJobs.length - 1] = queueables;
    },
    rollBack: drop,
  };
}

export const freshCounts = (): Counts => ({ dmlStatements: 0, dmlRows: 0, queries: 0, queryRows: 0, queryLocatorRows: 0, soslQueries: 0, asyncCalls: 0, futureCalls: 0, publishImmediate: 0, cursors: 0, cursorRows: 0, cursorFetches: 0, paginationCursors: 0, paginationCursorRows: 0 });

const freshCallouts = (): OrgState['callouts'] => ({ mock: undefined, webServiceMock: undefined, counts: [0], limit: MAX_CALLOUTS, pendingDml: false, savepoint: false, refusal: null });

const KINDS: Kinds<OrgState> = {
  jobs: {
    fresh: () => ({ queue: [], seq: 0, running: null, link: 0, started: false, stopped: false, queueableJobs: [0], scheduledNames: [], droppedNames: new Set(), current: null, signatures: new Set(), aborted: new Set() }),
    undo: undoJobs,
    carry: 'fresh',
  },
  store: {
    fresh: (run) => new LazyStore(run),
    undo(store) {
      const records = store.records.mark();
      const back = () => store.records.rollback(records);
      return { refuse: back, rollBack: back };
    },
    carry: (store, next) => store.copy(next),
  },
  savepoints: {
    fresh: () => [],
    undo(points) {
      const { length } = points;
      return { refuse: () => void (points.length = Math.min(points.length, length)) };
    },
    carry: 'fresh',
  },
  heldHistory: {
    fresh: () => [],
    undo(rows) {
      const held = [...rows];
      const back = () => void rows.splice(0, rows.length, ...held);
      return { refuse: back, rollBack: back };
    },
    carry: 'fresh',
  },
  user: { fresh: () => ({ runAs: [], contexts: [{}] }), undo: 'stays', carry: 'fresh' },
  mode: { fresh: () => ({ system: 0, user: 0, securityEnforced: 0 }), undo: 'stays', carry: 'fresh' },
  formerOwners: { fresh: () => new Set(), undo: 'stays', carry: 'fresh' },
  atStart: { fresh: () => ({}), undo: 'stays', carry: 'fresh' },
  limits: {
    fresh: () => ({ contexts: [freshCounts()], jobs: [] }),
    undo(s) {
      const current: Counts = s.jobs.at(-1) ?? s.contexts.at(-1)!;
      const counted = { ...current };
      return { refuse: () => void Object.assign(current, counted) };
    },
    carry: 'fresh',
  },
  callouts: {
    fresh: freshCallouts,
    undo(s) {
      const pendingDml = s.pendingDml;
      return { rollBack: () => void (s.pendingDml = pendingDml) };
    },
    carry: ({ pendingDml }, { host }) => ({ ...freshCallouts(), pendingDml: pendingDml && !host.runningLive() }),
  },
  email: { fresh: () => ({ counts: [0], reserved: 0 }), undo: 'stays', carry: 'fresh' },
  events: { fresh: () => ({ queue: [], published: new Map(), callbacks: [], subscribers: new Map() }), undo: 'stays', carry: 'fresh' },
  saves: { fresh: () => ({ depth: 0, underWay: [], triggers: [], firstDml: new Map(), insertedTaskStatus: new Map() }), undo: 'stays', carry: 'fresh' },
  cache: {
    fresh: () => ({ values: new Map(), expiries: new Map(), sizes: new Map(), revived: new Map() }),
    undo: 'stays',
    carry: ({ values, expiries, sizes }, { host }) => ({
      values: host.runningLive() ? carriedValues(values) : new Map([...values].map(([id, held]) => [id, new Map([...held].map(([k, v]): [string, Value] => [k, host.copy(v, true)]))])),
      expiries: new Map(expiries),
      sizes: new Map(sizes),
      revived: new Map(),
    }),
  },
  featureValues: { fresh: () => new Map(), undo: 'stays', carry: 'fresh' },
  search: { fresh: () => ({ fixedIds: [] }), undo: 'stays', carry: 'fresh' },
  referencedObjects: { fresh: () => new Set(), undo: 'stays', carry: 'fresh' },
  loadedIds: { fresh: () => new Map(), undo: 'stays', carry: 'fresh' },
  entityCache: {
    fresh: () => ({ versionData: new Map(), documents: new Map() }),
    undo(cache) {
      const versionData = new Map(cache.versionData);
      const documents = new Map(cache.documents);
      const back = () => {
        cache.versionData = new Map(versionData);
        cache.documents = new Map(documents);
      };
      return { refuse: back, rollBack: back };
    },
    carry: ({ versionData, documents }, { host }) => (host.runningLive() ? { versionData: new Map(), documents: new Map() } : { versionData: new Map(versionData), documents: new Map(documents) }),
  },
  loadedMetadata: {
    fresh: () => new Map(),
    undo(loaded) {
      const held = [...loaded];
      const back = () => {
        loaded.clear();
        for (const [type, rows] of held) loaded.set(type, rows);
      };
      return { refuse: back, rollBack: back };
    },
    carry: (loaded) => new Map(loaded),
  },
  picklistEntries: { fresh: () => ({ saved: new Set(), tried: new Set() }), undo: 'stays', carry: ({ saved, tried }) => ({ saved: new Set(), tried: new Set([...tried, ...saved]) }) },
};

const NAMES = Object.keys(KINDS) as (keyof OrgState)[];
const UNDONE = NAMES.filter((name) => KINDS[name].undo !== 'stays');

class Run {
  readonly host: OrgHost;

  constructor(host: OrgHost) {
    this.host = host;
    for (const name of NAMES) Object.assign(this, { [name]: KINDS[name].fresh(this as unknown as OrgRun) });
  }

  carry(host: OrgHost): OrgRun {
    const next = createOrgRun(host);
    for (const name of NAMES) {
      const carry = KINDS[name].carry as 'fresh' | ((state: unknown, next: OrgRun) => unknown);
      if (carry !== 'fresh') Object.assign(next, { [name]: carry((this as unknown as OrgRun)[name], next) });
    }
    return next;
  }
}

export const createOrgRun = (host: OrgHost): OrgRun => new Run(host) as unknown as OrgRun;

export interface UndoPoint {
  readonly records: Mark;
  refuse(): void;
  rollBack(): void;
}

export function undoPoint(run: OrgRun): UndoPoint {
  const records = run.store.records.mark();
  const taken = UNDONE.map((name) => (KINDS[name].undo as (state: unknown, run: OrgRun) => Undo)(run[name], run));
  return {
    records,
    refuse: () => taken.forEach((u) => u.refuse?.()),
    rollBack: () => taken.forEach((u) => u.rollBack?.()),
  };
}

export const adoptRecords = (run: OrgRun, snapshot: Snapshot): string[] => run.store.adopt(snapshot);

export function splitRun(run: OrgRun): { records: Snapshot; rest: OrgRun } | undefined {
  const records = run.store.made?.snapshot();
  if (!records) return undefined;
  const rest = Object.assign(createOrgRun(run.host), run);
  Object.assign(rest, { store: new LazyStore(rest) });
  return { records, rest };
}
