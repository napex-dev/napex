// The compile problems a preview holds: what is broken now, who loads it, and what a save mends.

import { existsSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';
import { ApexSyntaxError, parseTrigger, parseTypeDecl } from '@napex/apex-parser';
import type { CompileCheck } from '@napex/project/live';
import { codeFrame, type CompileProblem } from '../modules/index.ts';
import type { PreviewLog } from './session-log.ts';
import type { Source } from './source.ts';

export type ShownProblem = CompileProblem & { loadedBy: string[] };

export const isApex = (file: string) => /\.(cls|trigger)$/.test(file);

function syntaxOf(file: string): CompileProblem | undefined {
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
}

export type Problems = ReturnType<typeof compileProblems>;

export function compileProblems(source: () => Source, log: PreviewLog, tell: (problems: ShownProblem[]) => void) {
  const held = new Map<string, CompileProblem>();
  const told = new Set<string>();

  const of = (file: string) => (isApex(file) ? syntaxOf(file) : source().modules.check(file));

  const shown = (): ShownProblem[] => {
    const all = [...source().components().values()];
    return [...held.values()].map((problem) => {
      const bundle = all.find((c) => problem.file.startsWith(c.dir + sep))?.name;
      return { ...problem, loadedBy: bundle ? all.filter((c) => source().loads(c.name).bundles.has(bundle)).map((c) => c.name) : [] };
    });
  };

  const broken = (problem: CompileProblem) => {
    const before = held.get(problem.file);
    if (before?.message === problem.message && before.line === problem.line) return;
    held.set(problem.file, problem);
    log.add({ type: 'compile', ...problem });
    tell(shown());
  };

  return {
    shown,
    of,
    broken,
    reported({ message, file, line }: CompileCheck): CompileProblem {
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
    },
    forget: (file: string) => void held.delete(file),
    saved(files: Set<string>) {
      told.clear();
      for (const file of [...held.keys()]) {
        if (files.has(file)) continue;
        const now = existsSync(file) ? of(file) : undefined;
        if (now) broken(now);
        else held.delete(file);
      }
      tell(shown());
    },
  };
}
