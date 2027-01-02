// The run of an opened project: every input a runtime takes from it and its seed, assembled once, and a fresh runtime per root with what the root reaches loaded (docs/explanation/design/project.md).

import { DEFAULT_USER, type NativeClasses, type SeedRecord, type UserSettings } from '@napex/apex-model';
import { ApexSyntaxError, runtimeFactory, type LimitMode, type RunResult, type Runtime } from '@napex/apex-interpreter';
import { connectedPorts } from './ports.ts';
import { builtInClasses, dataWeaveScriptClasses, visualforceComponentsOf } from '@napex/apex-classes';
import { isSetupObject } from '@napex/org/saving';
import type { CheckCache } from '@napex/apex-type-checker';
import { fakeClasses, packageStubs, type OpenedProject, type SourceUnit } from '../open/index.ts';
import { projectNames } from './project-names.ts';
import { reachable, reachableFromScript, unitsWhenNeeded } from './reach.ts';
import { readSetupData } from '../setup/index.ts';
import { withSeededRecordTypes } from './seeded-record-types.ts';

export interface RunOptions {
  seed?: readonly SeedRecord[];
  checkCache?: CheckCache;
  census?: boolean;
  trace?: boolean;
  coverage?: boolean;
  heap?: LimitMode;
  timeout?: number;
}

export interface ProjectRun {
  project: OpenedProject;
  orgData: readonly SeedRecord[];
  forClass(className: string, warn: (message: string) => void): Runtime;
  forScript(source: string, warn: (message: string) => void): Runtime;
}

export const projectClasses = (project: OpenedProject): NativeClasses[] => [...builtInClasses, visualforceComponentsOf(project.components), dataWeaveScriptClasses(project.dataWeaveScripts, project.namespace), ...packageStubs(project)];

function namespacesOf(project: OpenedProject): string[] {
  return [project.namespace, ...[...(project.config.packages ?? []), ...project.sources].map((p) => p.namespace)].filter((n) => n !== undefined);
}

function runtimeUser(project: OpenedProject): UserSettings | undefined {
  const given = project.user;
  return given && { timeZone: given.timeZone ?? DEFAULT_USER.timeZone, locale: given.locale ?? DEFAULT_USER.locale, ...(given.currency && { currency: given.currency }) };
}

export function assembleRun(opened: OpenedProject, { seed: given = [], checkCache, census, coverage, trace, heap, timeout }: RunOptions = {}): ProjectRun {
  const { project, seed } = withSeededRecordTypes(opened, given);
  const orgData = seed.filter((r) => !isSetupObject(r.sobject));
  const setup = readSetupData(project);
  const inputs = {
    nativeClasses: projectClasses(project),
    orgTypes: project.schema,
    orgData,
    setupData: [...setup.records, ...seed.filter((r) => isSetupObject(r.sobject))],
    user: runtimeUser(project),
    labels: project.labels,
    translatedLabels: project.translatedLabels,
    namespace: project.namespace,
    featureParameters: project.featureParameters,
    pages: project.pages,
    names: projectNames(project),
    ...connectedPorts(project.flows, namespacesOf(project)),
    checkCache,
    census,
    coverage,
    trace,
    heap,
    timeout,
    leaveOut: project.leaveOut,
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
    project,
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
