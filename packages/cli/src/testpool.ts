// The worker threads of `napex test --jobs`: started before the classes to run are known, so they open the project while the main thread does.

import { availableParallelism, totalmem } from 'node:os';
import { extname } from 'node:path';
import { Worker } from 'node:worker_threads';
import { openSession, type ClassResult, type Session, type SessionOptions } from './testrun.ts';

/**
 * The Node flags the CLI starts with. Node runs the source as it is, by erasing its types, which costs nothing
 * while the code runs (a loader that rewrites every function does); the one flag loads the compile cache first.
 */
export const NODE_FLAGS = ['--import', new URL('./preload.mjs', import.meta.url).href];

/** The most a worker's heap may grow to: a worker that passes it dies, and its class is reported as a crash. */
const WORKER_HEAP_MB = 1536;

/**
 * A worker for every two cores: each brings garbage-collection and compiler threads of its own, and past
 * that the workers only slow each other (measured: 6 and 8 workers finish together on 12 cores, 12 later).
 * No more than fit in half the machine's memory with full heaps.
 */
export const defaultJobs = () => Math.max(1, Math.min(Math.ceil(availableParallelism() / 2), Math.floor(totalmem() / 2 / (WORKER_HEAP_MB * 1024 * 1024))));

export interface WorkerPool {
  /** Runs the targets in the order given, calling onResult as each finishes. Once: the workers end with the last target. */
  run(targets: string[], onResult: (r: ClassResult) => void): Promise<ClassResult[]>;
  /** Ends the workers without running anything. */
  close(): void;
}

const crash = (target: string, message: string): ClassResult => ({
  target,
  // The raw target: a namespaced `ns.Class` is not `Class.method`, and parseTarget cannot tell without the project.
  className: target,
  status: 'crash',
  methods: [],
  compileProblem: null,
  error: { message, frames: [] },
  ms: 0,
});

/**
 * Starts worker threads, each opening the project on its own. They wait for `run`. A worker that dies
 * reports the class it was running as a crash, and another takes its place.
 */
export function startPool(opts: SessionOptions, size: number): WorkerPool {
  /** undefined until `run` gives the targets. */
  let queue: string[] | undefined;
  let record: (r: ClassResult) => void = () => {};
  let failure: Error | undefined;
  let live = 0;
  let settle: { resolve: () => void; reject: (e: Error) => void } | undefined;
  /** Workers that are ready and wait for the targets. */
  const waiting: (() => void)[] = [];
  const all = new Set<Worker>();
  const fail = (e: Error) => {
    failure ??= e;
    // Nothing more runs: the other workers end too, so the process can.
    queue = [];
    for (const w of all) void w.terminate();
    settle?.reject(failure);
  };

  const spawn = () => {
    // .ts in a clone, .js in the packed package.
    const w = new Worker(new URL(`./testworker${extname(import.meta.url)}`, import.meta.url), {
      workerData: opts,
      // A worker inherits the flags the CLI was started with (a test runner has none, and its own are not for a worker).
      ...(process.execArgv.some((a) => a.includes('preload.mjs')) ? {} : { execArgv: NODE_FLAGS }),
      // Apex allows 1,000 nested calls; the main thread gets that from --stack-size.
      resourceLimits: { stackSizeMb: 256, maxOldGenerationSizeMb: WORKER_HEAP_MB },
    });
    live++;
    all.add(w);
    let current: string | undefined;
    let ready = false;
    const next = () => {
      if (!queue) return void waiting.push(next);
      current = queue.shift();
      if (current === undefined) void w.terminate();
      else w.postMessage(current);
    };
    w.on('message', (m: { ready: true } | { error: string } | { result: ClassResult }) => {
      if ('ready' in m) {
        ready = true;
        next();
      } else if ('error' in m) {
        fail(new Error(m.error));
        void w.terminate();
      } else {
        current = undefined;
        record(m.result);
        next();
      }
    });
    const gone = (reason: string) => {
      live--;
      all.delete(w);
      if (current !== undefined) {
        record(crash(current, reason));
        current = undefined;
        if (queue?.length) spawn();
      } else if (!ready && (!queue || queue.length)) fail(new Error(reason));
      if (live === 0) settle?.resolve();
    };
    let exited = false;
    w.on('error', (e: Error) => {
      if (exited) return;
      exited = true;
      gone(`worker died: ${e.message}`);
    });
    w.on('exit', (code) => {
      if (exited) return;
      exited = true;
      gone(code === 0 ? 'worker ended' : `worker exited with code ${code}`);
    });
  };
  for (let i = 0; i < size; i++) spawn();

  return {
    async run(targets, onResult) {
      const results: ClassResult[] = [];
      record = (r) => {
        results.push(r);
        onResult(r);
      };
      await new Promise<void>((resolve, reject) => {
        settle = { resolve, reject };
        if (failure) return reject(failure);
        queue = [...targets];
        for (const next of waiting.splice(0)) next();
        if (live === 0) resolve();
      });
      return results;
    },
    close() {
      queue = [];
      for (const w of all) void w.terminate();
    },
  };
}

/**
 * Runs the targets, calling onResult as each finishes. jobs <= 1, or one target,
 * runs here; otherwise on that many worker threads (those of `pool`, if one was
 * started ahead), each with its own opened project.
 */
export async function runTargets(
  opts: SessionOptions,
  targets: string[],
  jobs: number,
  onResult: (r: ClassResult) => void,
  session?: Session,
  pool?: WorkerPool,
): Promise<ClassResult[]> {
  const workers = Math.min(jobs, targets.length);
  if (workers <= 1) {
    pool?.close();
    const results: ClassResult[] = [];
    const s = session ?? openSession(opts);
    for (const t of targets) {
      const r = s.run(t);
      results.push(r);
      onResult(r);
    }
    return results;
  }
  return (pool ?? startPool(opts, workers)).run(targets, onResult);
}
