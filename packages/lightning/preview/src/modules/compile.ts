// Compiles one file of a component bundle with the LWC compiler, and turns a failure into a file, line and code frame.

import { transformSync } from '@lwc/compiler';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire, stripTypeScriptTypes } from 'node:module';
import { basename, join } from 'node:path';
import { patched } from './patches.ts';

export interface CompileProblem {
  file: string;
  line?: number;
  column?: number;
  message: string;
  code?: string;
}

export class CompileError extends Error {
  readonly problem: CompileProblem;
  constructor(problem: CompileProblem) {
    super(`${problem.file}:${problem.line ?? 1}: ${problem.message}`);
    this.problem = problem;
  }
}

export function codeFrame(source: string, line: number, column?: number): string {
  const lines = source.split('\n');
  const from = Math.max(0, line - 3);
  return lines
    .slice(from, line + 2)
    .map((text, i) => {
      const n = from + i + 1;
      const row = `${n === line ? '>' : ' '} ${String(n).padStart(4)} | ${text}`;
      return n === line && column ? `${row}\n       | ${' '.repeat(Math.max(0, column - 1))}^` : row;
    })
    .join('\n');
}

export interface CompileInput {
  file: string;
  name: string;
  namespace: string;
  scoped?: boolean;
}

const OPTIONS = {
  enableLwcOn: true,
  enableDynamicComponents: true,
  enableSyntheticElementInternals: true,
  enableStaticContentOptimization: false,
  outputConfig: { sourcemap: 'inline' as const },
};

export function compileFile({ file, name, namespace, scoped }: CompileInput, source = readFileSync(file, 'utf8')): string {
  try {
    const script = file.endsWith('.ts') ? stripTypeScriptTypes(source) : source;
    const result = transformSync(script, basename(file), { name, namespace, scopedStyles: !!scoped, ...OPTIONS });
    return result.code;
  } catch (err) {
    const e = err as { message: string; location?: { line: number; column: number } };
    const line = e.location?.line;
    const column = e.location?.column;
    const message = e.message.split('\n')[0]!.replace(/^(SyntaxError: )?(LWC\d+: )?(\/[^:]+: )?/, '$2').replace(/ For more information.*$/, '').replace(/ \(\d+:\d+\)$/, '');
    throw new CompileError({ file, line, column, message, ...(line && { code: codeFrame(source, line, column) }) });
  }
}

const compilerVersion = (createRequire(import.meta.url)('@lwc/compiler/package.json') as { version: string }).version;

export const ownCode = readFileSync(new URL(import.meta.url));

export function compileCached(input: CompileInput, cacheDir: string): string {
  const source = patched(input.file, readFileSync(input.file, 'utf8'));
  const key = createHash('sha1').update(ownCode).update(`${compilerVersion}\0${JSON.stringify(OPTIONS)}\0${input.name}\0${input.namespace}\0${input.scoped ?? ''}\0${basename(input.file)}\0${source}`).digest('hex');
  const cached = join(cacheDir, `${key}.js`);
  try {
    return readFileSync(cached, 'utf8');
  } catch {
    const code = compileFile(input, source);
    try {
      mkdirSync(cacheDir, { recursive: true });
      writeFileSync(cached, code);
    } catch {
    }
    return code;
  }
}
