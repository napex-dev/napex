// The JUnit file of `napex test --junit` (docs/explanation/design/distribution.md), which CI systems read: class results in, XML text out.

import type { ClassResult, MethodSummary, TestReport } from '@napex/project/testing';
import { splitArgv } from '../../flags.ts';
import { CliError, type Invocation } from '../../invocation.ts';
import { withoutInstallPaths } from '../../shownpath.ts';
import { reportFileOf, writeReportFile } from './reportfile.ts';

interface Problem {
  element: 'failure' | 'error' | 'skipped';
  message: string;
  type?: string;
  trace?: string | null;
}

interface TestCase {
  name: string;
  ms: number;
  problem?: Problem;
  leftOut?: string[];
}

interface Suite {
  name: string;
  ms: number;
  cases: TestCase[];
}

function methodProblem(m: MethodSummary, allowGaps: boolean): Problem | undefined {
  if (m.notImplemented) return { element: allowGaps ? 'skipped' : 'error', message: m.notImplemented, type: m.stoppedBy === 'setup' ? 'Setup' : 'Gap' };
  if (m.outcome === 'Pass') return undefined;
  const message = m.message ?? '';
  if (m.timedOut) return { element: 'error', message, type: 'Timeout', trace: m.stackTrace };
  return { element: 'failure', message, type: /^([\w.]+): /.exec(message)?.[1], trace: m.stackTrace };
}

function casesOf(r: ClassResult, allowGaps: boolean): TestCase[] {
  const one = (problem: Problem): TestCase[] => [{ name: r.className, ms: r.ms, problem }];
  if (r.status === 'compile-error') return one({ element: 'error', message: r.compileProblem ?? '', type: 'CompileError' });
  if (r.status === 'crash') return one({ element: 'error', message: withoutInstallPaths(r.error?.message ?? ''), type: 'Crash', trace: withoutInstallPaths(r.error?.frames.join('\n') ?? '') });
  return r.methods.map((m) => ({ name: m.name, ms: m.ms, problem: methodProblem(m, allowGaps), leftOut: m.leftOut }));
}

function suitesOf({ classes: results, allowGaps }: Pick<TestReport, 'classes' | 'allowGaps'>): Suite[] {
  const suites = new Map<string, Suite>();
  for (const r of results) {
    const suite = suites.get(r.className) ?? { name: r.className, ms: 0, cases: [] };
    suite.ms += r.ms;
    suite.cases.push(...casesOf(r, allowGaps));
    suites.set(r.className, suite);
  }
  return [...suites.values()];
}

const NOT_XML = /[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;', '\t': '&#9;', '\n': '&#10;', '\r': '&#13;' };

const escaped = (text: string, which: RegExp): string => text.replace(NOT_XML, '\uFFFD').replace(which, (c) => ENTITIES[c]!);
const attribute = (text: string): string => escaped(text, /[&<>"'\t\n\r]/g);
const content = (text: string): string => escaped(text, /[&<>\r]/g);

const seconds = (ms: number): string => (ms / 1000).toFixed(3);

const sum = (suites: Suite[]): number => suites.reduce((ms, s) => ms + s.ms, 0);

const countsOf = (cases: TestCase[]): string => {
  const count = (element: Problem['element']) => cases.filter((c) => c.problem?.element === element).length;
  const skipped = count('skipped');
  return `tests="${cases.length}" failures="${count('failure')}" errors="${count('error')}"${skipped ? ` skipped="${skipped}"` : ''}`;
};

function testcaseLines(suite: string, c: TestCase): string[] {
  const open = `    <testcase classname="${attribute(suite)}" name="${attribute(c.name)}" time="${seconds(c.ms)}"`;
  const note = c.leftOut ? [`      <system-out>${content(`left out: ${c.leftOut.join(', ')}`)}</system-out>`] : [];
  if (!c.problem) return note.length ? [`${open}>`, ...note, '    </testcase>'] : [`${open}/>`];
  const { element, message, type, trace } = c.problem;
  const typed = type ? ` type="${attribute(type)}"` : '';
  const body = [message, trace].filter(Boolean).join('\n');
  return [`${open}>`, `      <${element} message="${attribute(message)}"${typed}>${content(body)}</${element}>`, ...note, '    </testcase>'];
}

export const junitText = (report: Pick<TestReport, 'classes' | 'allowGaps'>): string => documentOf(suitesOf(report));

function junitErrorText(reason: string): string {
  const problem: Problem = { element: 'error', message: withoutInstallPaths(reason), type: 'RunError' };
  return documentOf([{ name: 'napex', ms: 0, cases: [{ name: 'test run', ms: 0, problem }] }]);
}

function documentOf(suites: Suite[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites ${countsOf(suites.flatMap((s) => s.cases))} time="${seconds(sum(suites))}">`,
    ...suites.flatMap((s) => [`  <testsuite name="${attribute(s.name)}" ${countsOf(s.cases)} time="${seconds(s.ms)}">`, ...s.cases.flatMap((c) => testcaseLines(s.name, c)), '  </testsuite>']),
    '</testsuites>',
  ]
    .map((line) => `${line}\n`)
    .join('');
}

export interface Junit {
  write(report: TestReport): boolean;
  stopped(reason: string): void;
}

export function junitRequest(inv: Invocation): Junit | undefined {
  const file = reportFileOf(inv, '--junit');
  if (!file) return undefined;
  if (inv.has('--census')) throw new CliError('--junit does not go with --census: a census is a report, not a verdict');
  let written = false;
  const put = (text: string): boolean => {
    written = true;
    return writeReportFile(inv, '--junit', file, text);
  };
  return {
    write: (report) => put(junitText(report)),
    stopped: (reason) => {
      if (!written) put(junitErrorText(reason));
    },
  };
}

export function junitOfRefused(argv: string[], reason: string, cwd: string): void {
  const file = splitArgv(argv).given.get('--junit');
  if (file) writeReportFile({ cwd, json: true }, '--junit', file, junitErrorText(reason));
}
