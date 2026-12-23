// The run of an opened project: every input a runtime takes from it and its seed, assembled once, and a fresh runtime per root with what the root reaches loaded (docs/explanation/design/project.md).

import { DEFAULT_USER, type SeedRecord, type UserSettings } from '@napex/plugin-api';
import { runtimeFactory, type Runtime } from '@napex/runtime';
import { ORGANIZATION_ID, RUNNING_USER_ID, isSetupObject, readSeed, readSetupRecords, stdlib, visualforceComponentsOf } from '@napex/stdlib';
import type { CheckCache } from '@napex/types';
import type { OpenedProject } from './open.ts';
import { fakeClasses, stubPlugins } from './packages.ts';
import { reachable, reachableFromScript } from './reach.ts';
import { seedFiles } from './seed.ts';
import type { SourceUnit } from './sources.ts';

/** What one command wants of a run and another does not. */
export interface RunOptions {
  /** The org's existing records (`readOrgData`). The setup objects' are seen by every test, the rest only by SeeAllData tests and scripts (docs/explanation/design/project.md). */
  seed?: readonly SeedRecord[];
  /** Kept checks of loaded classes, for a caller that makes many runtimes of one run. */
  checkCache?: CheckCache;
  /** A gap census run (docs/explanation/design/tests.md). */
  census?: boolean;
  /** A coverage run (docs/explanation/design/coverage.md). */
  coverage?: boolean;
}

/** A project ready to run. Its runtimes share only read-only inputs. */
export interface ProjectRun {
  /** The seeded records only SeeAllData tests and scripts see. */
  orgData: readonly SeedRecord[];
  /** A new runtime with the classes and triggers the class reaches, plus every fake. `warn` is told what a save could not run. */
  forClass(className: string, warn: (message: string) => void): Runtime;
  /** The same for an anonymous Apex script; the caller runs it. */
  forScript(source: string, warn: (message: string) => void): Runtime;
}

/** The org's existing data from the seed folder, checked against the project schema (docs/explanation/design/data.md). Throws on a folder or a file it cannot use. */
export function readOrgData(project: OpenedProject, seedDir?: string): { records: SeedRecord[]; files: number; warnings: string[] } {
  const files = seedFiles(seedDir);
  if (!files.length) return { records: [], files: 0, warnings: [] };
  const seed = readSeed(files, (name) => project.schema.sobject(name));
  return { records: seed.records, files: files.length, warnings: seed.warnings };
}

/** The setup objects' records of the project (built in, source, the user flags; docs/explanation/design/project.md), typed against its describes. */
function readSetupData(project: OpenedProject): SeedRecord[] {
  const sets = project.setupRecords(RUNNING_USER_ID, ORGANIZATION_ID);
  return sets.length ? readSetupRecords(sets, (name) => project.schema.sobject(name)) : [];
}

/** The running user's time zone and locale: what `--timezone` and `--locale` gave, else the runtime's default. Undefined when none was given. */
function runtimeUser(project: OpenedProject): UserSettings | undefined {
  const given = project.user;
  return given && { timeZone: given.timeZone ?? DEFAULT_USER.timeZone, locale: given.locale ?? DEFAULT_USER.locale, ...(given.currency && { currency: given.currency }) };
}

export function assembleRun(project: OpenedProject, { seed = [], checkCache, census, coverage }: RunOptions = {}): ProjectRun {
  const orgData = seed.filter((r) => !isSetupObject(r.sobject));
  const inputs = {
    plugins: [...stdlib, visualforceComponentsOf(project.components), ...stubPlugins(project)],
    orgTypes: project.schema,
    orgData,
    setupData: [...readSetupData(project), ...seed.filter((r) => isSetupObject(r.sobject))],
    user: runtimeUser(project),
    labels: project.labels,
    featureParameters: project.featureParameters,
    pages: project.pages,
    flows: project.flows,
    checkCache,
    census,
    coverage,
  };
  const fakes = fakeClasses(project);
  const newRuntime = runtimeFactory(inputs);

  const loaded = (reached: SourceUnit[], warn: (message: string) => void): Runtime => {
    const runtime = newRuntime(warn);
    for (const unit of new Set([...reached, ...fakes])) {
      if (unit.kind === 'trigger') runtime.loadTrigger(unit.source, unit.file, unit.apiVersion);
      else runtime.loadClass(unit.source, unit.file, unit.namespace ?? undefined, unit.apiVersion);
    }
    return runtime;
  };

  return {
    orgData,
    forClass: (className, warn) => loaded(reachable(project, className), warn),
    forScript: (source, warn) => loaded(reachableFromScript(project, source), warn),
  };
}
