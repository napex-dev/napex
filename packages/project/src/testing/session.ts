// Running test classes on an opened project: each class gets a fresh runtime (docs/explanation/design/project.md).
import { CheckCache } from '@napex/apex-type-checker';
import type { LimitMode } from '@napex/apex-interpreter';
import { openProject, type OpenedProject, type ProjectFlags } from '../open/index.ts';
import { assembleRun, isTestClass } from '../run/index.ts';
import { readOrgData } from '../setup/index.ts';
import { resultOfError, resultOfRun, type ClassResult } from './results.ts';

export class TestRefused extends Error {}

export interface SessionOptions {
  folder: string;
  seedDir?: string;
  flags?: ProjectFlags;
  census?: boolean;
  trace?: boolean;
  debug?: boolean;
  coverage?: boolean;
  heap?: LimitMode;
  timeout?: number;
}

function parseTarget(project: OpenedProject, target: string): { className: string; methods?: string[] } {
  const dot = target.lastIndexOf('.');
  if (dot < 0 || project.classes.has(target.toLowerCase())) return { className: target };
  return { className: target.slice(0, dot), methods: target.slice(dot + 1).split(',').map((m) => m.trim()).filter(Boolean) };
}

export interface Session {
  project: OpenedProject;
  orgDataCount: number;
  seedFiles: number;
  seedWarnings: string[];
  discover(includePackages?: boolean): string[];
  run(target: string): ClassResult;
}

function projectOrRefuse({ folder, flags }: SessionOptions): OpenedProject {
  try {
    return openProject(folder, flags);
  } catch (err) {
    throw new TestRefused((err as Error).message);
  }
}

export function openSession(opts: SessionOptions): Session {
  const project = projectOrRefuse(opts);
  const data = readOrgData(project, opts.seedDir);
  const checkCache = !process.env.NAPEX_NO_CACHE ? new CheckCache() : undefined;
  const assembled = assembleRun(project, { seed: data.records, checkCache, census: opts.census, coverage: opts.coverage, trace: opts.trace, heap: opts.heap, timeout: opts.timeout });

  return {
    project,
    orgDataCount: assembled.orgData.length,
    seedFiles: data.files,
    seedWarnings: data.warnings,
    discover(includePackages = false) {
      const names = new Set<string>();
      for (const c of new Set(project.classes.values())) {
        if ((c.namespace && !includePackages) || !isTestClass(c.source)) continue;
        names.add(c.namespace ? `${c.namespace}.${c.name}` : c.name);
      }
      return [...names].sort((a, b) => a.localeCompare(b));
    },
    run(target) {
      const start = performance.now();
      const { className, methods } = parseTarget(project, target);
      const warned = new Set<string>();
      const done = (r: ClassResult): ClassResult => ({ ...r, ms: Math.round(performance.now() - start), ...(warned.size ? { warnings: [...warned] } : {}) });
      try {
        const run = assembled.forClass(className, (w) => warned.add(w)).runTests(className, methods);
        return done(resultOfRun(target, run, opts.debug));
      } catch (err) {
        return done(resultOfError(target, className, err));
      }
    },
  };
}

