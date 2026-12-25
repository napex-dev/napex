// The run of an opened project: every input a runtime takes from it and its seed, assembled once, and a fresh runtime per root with what the root reaches loaded (docs/explanation/design/project.md).

import { DEFAULT_USER, type NativeClasses, type SeedRecord, type UserSettings } from '@napex/apex-model';
import { ApexSyntaxError, runtimeFactory, type RunResult, type Runtime } from '@napex/apex-interpreter';
import { connectedPorts } from './ports.ts';
import { builtInClasses, visualforceComponentsOf } from '@napex/apex-classes';
import { isSetupObject } from '@napex/org/saving';
import type { CheckCache } from '@napex/apex-type-checker';
import { fakeClasses, packageStubs, type OpenedProject, type SourceUnit } from '../open/index.ts';
import { reachable, reachableFromScript, unitsWhenNeeded } from './reach.ts';
import { readSetupData } from '../setup/index.ts';

export interface RunOptions {
  seed?: readonly SeedRecord[];
  checkCache?: CheckCache;
  census?: boolean;
  trace?: boolean;
  coverage?: boolean;
}

export interface ProjectRun {
  orgData: readonly SeedRecord[];
  forClass(className: string, warn: (message: string) => void): Runtime;
  forScript(source: string, warn: (message: string) => void): Runtime;
}

export const projectClasses = (project: OpenedProject): NativeClasses[] => [...builtInClasses, visualforceComponentsOf(project.components), ...packageStubs(project)];

function runtimeUser(project: OpenedProject): UserSettings | undefined {
  const given = project.user;
  return given && { timeZone: given.timeZone ?? DEFAULT_USER.timeZone, locale: given.locale ?? DEFAULT_USER.locale, ...(given.currency && { currency: given.currency }) };
}

export function assembleRun(project: OpenedProject, { seed = [], checkCache, census, coverage, trace }: RunOptions = {}): ProjectRun {
  const orgData = seed.filter((r) => !isSetupObject(r.sobject));
  const setup = readSetupData(project);
  const inputs = {
    nativeClasses: projectClasses(project),
    orgTypes: project.schema,
    orgData,
    setupData: [...setup.records, ...seed.filter((r) => isSetupObject(r.sobject))],
    user: runtimeUser(project),
    labels: project.labels,
    featureParameters: project.featureParameters,
    pages: project.pages,
    ...connectedPorts(project.flows),
    checkCache,
    census,
    coverage,
    trace,
  };
  const fakes = fakeClasses(project);
  const newRuntime = runtimeFactory(inputs);
  const later = unitsWhenNeeded(project);

  const loaded = (reached: SourceUnit[], warn: (message: string) => void): Runtime => {
    for (const warning of setup.warnings) warn(warning);
    const runtime = newRuntime(warn, later);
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

export function runScript(run: ProjectRun, source: string, file: string, warn: (message: string) => void): RunResult {
  let runtime: Runtime;
  try {
    runtime = run.forScript(source, warn);
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    return { compiled: false, compileProblem: err.message, debug: [], exception: null, notImplemented: null };
  }
  return runtime.runAnonymous(source, file);
}
