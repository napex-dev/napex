# Each test class runs on a fresh runtime, and workers share only read-only inputs

## Context

Test classes run in this process or on worker threads, and results must match a fresh napex test of that class.

## Decision

Every class gets a runtime built from nothing; only read-only inputs such as the check cache and resolved flags are shared. The default worker count follows the time the classes took last time, bounded by half the cores and by memory. All runs on a machine share one worker slot for every two cores, and each run always gets one worker, workers start before the classes are known where that pays, and the slowest classes go first using times kept in the user cache, except on one worker, which starts at the quick end.

## Consequences

State of one run must not be kept in anything shared. Timing files are a hint only and may be missing or unwritable.

## In the code

- `packages/project/src/testing/run-tests.ts`, `runTests.pool`: The workers open the project while the main thread does: they are started before the classes are known. A covering run most often selects a few classes, so its workers wait until those are known.
- `packages/project/src/testing/times.ts`, `keepTimes`: Test times are kept in the user cache folder, never in the project (docs/explanation/design/project.md).
- `packages/cli/src/commands/test-run/test.ts`, `testCommand.several`: A census is a report over classes, so a census of one class is a run of several.
- `packages/project/src/testing/pool.ts`, `WORKER_HEAP_MB`: The most a worker's heap may grow to: a worker that passes it dies, and its class is reported as a crash.
- `packages/project/src/testing/pool.ts`, `defaultJobs`: A worker for every two cores: each brings garbage-collection and compiler threads of its own, and past that the workers only slow each other (measured: 6 and 8 workers finish together on 12 cores, 12 later). No more than fit in half the machine's memory with full heaps.
- `packages/project/src/testing/pool.ts`, `SLOTS`: Agents run `napex test` in several worktrees at once, and each run alone took half the cores and up to 4 GB. A slot is a machine lock, so the system takes it back from a run that dies. A run that finds none free works on one worker without a slot, so no run waits, and takes a slot that comes free while classes are left.
- `packages/project/src/testing/pool.ts`, `takeSlot`: A machine whose lock folder cannot be written has no shared count.
- `packages/project/src/testing/pool.ts`, `fromTheQuickEnd`: With every worker on the slowest classes, a run shows nothing for its first seconds. One worker from the other end shows results early and costs nothing (measured on NPSP: first result after 1.2 s instead of 3.3 s, and 12.0 s in total either way).
- `packages/project/src/testing/pool.ts`, `starting`: A worker still opening the project when the last class is given out has nothing to run, and the run would wait for it.
- `packages/project/src/testing/times.ts`, `MS_FOR_A_WORKER`: A worker opens the project and compiles Napex again, so for a short run it costs more than it saves (measured: NebulaLogger takes 1.8 s on 4 workers and on 6, for 11 and 14 seconds of CPU, and 2.5 s on 2).
- `packages/project/src/testing/pool.ts`, `crash.className`: The raw target: a namespaced `ns.Class` is not `Class.method`, and parseTarget cannot tell without the project.
- `packages/project/src/testing/run-tests.ts`, `runTests`: Running test classes: one class, several, or every one of a project, in this process or on worker threads. Each class gets a runtime of its own, built from nothing, so it starts from what a fresh `napex test` process starts from (org data, statics, limits, async queues, mocks); only the read-only inputs of the assembled run are shared (docs/explanation/design/project.md).
- `packages/project/src/testing/session.ts`, `SessionOptions.flags`: The flags .napexrc and the command line gave the project (resolved once, so a worker re-reads no file).
- `packages/project/src/testing/session.ts`, `Session.run`: Runs one test class (or "Class.method,method") on a runtime of its own. Never throws.
- `packages/project/src/testing/session.ts`, `openSession.checkCache`: One check cache for the session's runtimes: a class most test classes reach is checked once.
- `packages/project/src/testing/results.ts`, `resultOfRun`: A class's test run as plain data: what a worker thread sends and the reports read. `ms` is the caller's to set.
- `packages/project/src/testing/times.ts`, `slowestFirst`: The targets, slowest first by their last run; one never timed comes before all, as it may be the slowest.
