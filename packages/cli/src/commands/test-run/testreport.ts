// Terminal output of a test run, written from its result: each failure, what the project's setup and Napex itself lack, and one line with the verdict.

import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import pc from 'picocolors';
import { featureOf, FULL_CHECK, type CensusGap, type CensusReport, type ClassResult, type Covering, type MethodSummary, type Opened, type RunCoverage, type TestReport } from '@napex/project/testing';
import { debugBlock, sym, wayPast } from '../../format.ts';
import { shownPath } from '../../shownpath.ts';
import { coverageText } from './coveragetext.ts';

const WIDEST = 100;

export const reportWidth = (): number => Math.min((process.stdout.columns ?? WIDEST + 1) - 1, WIDEST);

export const duration = (ms: number): string => (ms < 1 ? '<1 ms' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);

const shownWidth = (text: string): number => stripVTControlCharacters(text).length;

export const ends = (left: string, right: string, width: number): string => left + ' '.repeat(Math.max(2, width - shownWidth(left) - shownWidth(right))) + right;

const number = (n: number): string => n.toLocaleString('en-US');
const counted = (n: number, one: string, many = `${one}s`): string => `${number(n)} ${n === 1 ? one : many}`;

function wrapped(text: string, indent: string, paint: (line: string) => string = (line) => line): string[] {
  const room = process.stdout.isTTY ? reportWidth() - indent.length : Infinity;
  return text.split('\n').flatMap((line) => {
    const lines = [''];
    for (const word of line.split(' ')) {
      const last = lines.at(-1)!;
      if (last && last.length + 1 + word.length > room) lines.push(word);
      else lines[lines.length - 1] = last ? `${last} ${word}` : word;
    }
    return lines;
  }).map((line) => (line ? indent + paint(line) : ''));
}

const ACCESS_DENIED = /Access to entity '|fields being inaccessible|insufficient access rights on object/;

export function accessHint({ classes }: Pick<TestReport, 'classes'>): string | undefined {
  if (!classes.some((c) => c.methods.some((m) => m.message && ACCESS_DENIED.test(m.message)))) return undefined;
  return pc.yellow(` A test failed for lack of access. The running user holds only the permissions it is given: assign the permission sets the tests need with --assign-perms <set,set> or --assign-psg <group>, or wrap the code in System.runAs.`);
}

export interface Places {
  cwd: string;
  fileOf: Opened['fileOf'];
}

const linkOf = (place: string): string => pc.cyan(place);

function stackLines(trace: string | null, { cwd, fileOf }: Places): string[] {
  return (trace ?? '').split('\n').filter(Boolean).map((frame, i) => {
    const [, kind, unit, line] = /^(Class|Trigger)\.(.+?): line (\d+), column \d+$/.exec(frame) ?? [];
    const file = unit && fileOf(unit, kind === 'Trigger' ? 'trigger' : 'class');
    const place = file ? `${shownPath(cwd, file)}:${line}` : frame;
    return `   ${i ? pc.dim(place) : linkOf(place)}`;
  });
}

function comparison(message: string): { text: string; expected?: string; actual?: string } {
  const text = message.replace(/^System\.AssertException: Assertion Failed(?:: )?/, '') || 'Assertion failed';
  const parts = text.split(/(?:: |^)Expected: /);
  const values = parts.at(-1)!.split(', Actual: ');
  if (parts.length !== 2 || values.length !== 2) return { text };
  return { text: parts[0] || 'Assertion failed', expected: values[0]!, actual: values[1]! };
}

function comparisonLines(expected: string, actual: string): string[] {
  if (!/\n/.test(expected + actual) && expected.length + actual.length < 60) return [`   ${pc.dim('expected')} ${pc.green(expected)}   ${pc.dim('got')} ${pc.red(actual)}`];
  return [`   ${pc.dim('expected')}`, ...wrapped(expected, '     ', pc.green), `   ${pc.dim('got')}`, ...wrapped(actual, '     ', pc.red)];
}

const COMPILE_ERROR = /^compile error: /;

export const isCompileError = (m: MethodSummary): boolean => COMPILE_ERROR.test(m.message ?? '');

export function failureBlock(m: MethodSummary, places: Places, className?: string): string {
  const message = m.message ?? '';
  const place = isCompileError(m) ? placeIn(message, places.cwd) : undefined;
  const { text, expected, actual } = comparison(place ? withoutPlace(message) : message);
  return [
    ` ${sym.fail} ${className ? `${pc.bold(className)} ${pc.dim('›')} ${m.name}` : pc.bold(m.name)}`,
    ...wrapped(text, '   '),
    ...(expected === undefined ? [] : comparisonLines(expected, actual!)),
    ...(place ? [`   ${linkOf(place)}`] : []),
    ...stackLines(m.stackTrace, places),
    '',
  ].join('\n');
}

export function crashBlock(r: ClassResult): string {
  return [` ${sym.fail} ${pc.bold(r.className)}`, ...wrapped(r.error?.message ?? 'crashed', '   ', pc.red), ...(r.error?.frames ?? []).map((f) => `   ${pc.dim(f)}`), ''].join('\n');
}

export function failureLine(m: MethodSummary, className: string): string {
  return ` ${sym.fail} ${pc.bold(className)} ${pc.dim('›')} ${m.name}  ${pc.dim((m.message ?? '').split('\n')[0]!)}`;
}

const placeIn = (message: string, cwd: string): string | undefined => {
  const [, file, line] = /\(((?:\/|[A-Za-z]:)[^()]*?):(\d+)(?::\d+)?\)\s*$/.exec(message) ?? [];
  return file && `${shownPath(cwd, file)}:${line}`;
};

const withoutPlace = (message: string): string => message.replace(/\s*\([^()]*\)\s*$/, '');

function stopBlock(m: MethodSummary, cwd: string): string {
  const place = placeIn(m.notImplemented!, cwd);
  const why = m.stoppedBy === 'setup' ? 'Your project lacks something this test needs' : 'Napex does not support this yet';
  return [` ${sym.todo} ${pc.bold(m.name)}`, `   ${pc.yellow(why)}`, ...wrapped(featureOf(m.notImplemented!), '   '), ...(place ? [`   ${linkOf(place)}`] : []), ...(m.canLeaveOut ? [`   ${wayPast(m.canLeaveOut)}`] : []), ''].join('\n');
}

export interface Tally {
  passed: number;
  passedWithout: number;
  failed: number;
  gaps: number;
  setup: number;
  notCompiled: number;
  crashed: number;
  empty: number;
}

export function tallyOf(classes: readonly ClassResult[]): Tally {
  const status = (s: ClassResult['status']) => classes.filter((r) => r.status === s).length;
  const methods = classes.flatMap((r) => r.methods);
  const stopped = methods.filter((m) => m.notImplemented);
  const setup = stopped.filter((m) => m.stoppedBy === 'setup').length;
  const passes = methods.filter((m) => m.outcome === 'Pass');
  const passed = passes.length;
  const passedWithout = passes.filter((m) => m.leftOut).length;
  return { passed, passedWithout, failed: methods.length - passed - stopped.length, gaps: stopped.length - setup, setup, notCompiled: status('compile-error'), crashed: status('crash'), empty: status('empty') };
}

export function countsLine(t: Tally): string {
  const bad = [
    t.failed && pc.red(pc.bold(`${number(t.failed)} failed`)),
    t.notCompiled && pc.red(pc.bold(`${counted(t.notCompiled, 'class', 'classes')} did not compile`)),
    t.crashed && pc.red(pc.bold(`${counted(t.crashed, 'class', 'classes')} did not run`)),
  ].filter((part) => part !== 0);
  const stops = [t.setup && pc.yellow(counted(t.setup, 'setup problem')), t.gaps && pc.yellow(counted(t.gaps, 'gap'))].filter((part) => part !== 0);
  const passed = pc.green(pc.bold(`${number(t.passed)} passed`));
  const without = t.passedWithout ? [pc.yellow(`${number(t.passedWithout)} of them with something left out`)] : [];
  return [...bad, passed, ...without, ...stops].join(pc.dim(' · '));
}

export function verdictLines({ classes, passed, named, summary, coverage }: Pick<TestReport, 'classes' | 'passed' | 'named' | 'summary' | 'coverage'>): string {
  const t = tallyOf(classes);
  const empty = named ? t.empty : 0;
  const ran = t.passed + t.failed + t.gaps + t.setup + t.notCompiled + t.crashed + empty;
  const broken = !ran || t.failed || t.notCompiled || t.crashed || empty || coverage?.verdict?.passed === false;
  const symbol = broken ? sym.fail : passed || (t.passed && !t.setup) ? sym.pass : sym.todo;
  const clean = ran === t.passed && !t.passedWithout;
  const words = !ran ? 'No tests ran' : clean ? pc.green(pc.bold(t.passed === 1 ? '1 test passed' : `All ${number(t.passed)} tests passed`)) : countsLine(t) + (empty ? pc.dim(` · ${counted(empty, 'class', 'classes')} without tests`) : '');
  const width = reportWidth();
  return [` ${pc.dim('─'.repeat(width - 2))}`, ends(` ${symbol} ${words}`, `${pc.bold(duration(summary.ms))} `, width)].join('\n');
}

export function classLine(r: ClassResult): string {
  const symbol = { pass: sym.pass, fail: sym.fail, 'compile-error': sym.fail, crash: sym.fail, 'not-implemented': sym.todo, empty: sym.none }[r.status];
  const detail = r.status === 'empty' ? pc.dim('no test methods') : r.status === 'compile-error' ? pc.red('did not compile') : r.status === 'crash' ? pc.red('did not run') : countsLine(tallyOf([r]));
  return ` ${symbol} ${r.className}  ${detail}  ${pc.dim(duration(r.ms))}`;
}

const leftOutLines = (m: MethodSummary, indent: string): string[] => (m.leftOut ? [pc.yellow(`${indent}left out: ${m.leftOut.join(', ')}`)] : []);

export function methodLines(r: ClassResult): string[] {
  return r.methods.flatMap((m) => {
    const trace = m.debug?.filter((d) => d.level === 'TRACE') ?? [];
    const line = `     ${m.outcome === 'Pass' ? sym.pass : m.notImplemented ? sym.todo : sym.fail} ${m.name}  ${pc.dim(m.notImplemented ? featureOf(m.notImplemented) : duration(m.ms))}`;
    return [line, ...leftOutLines(m, '       '), ...(trace.length ? [debugBlock(trace, '        ')] : [])];
  });
}

function coverageBlock(coverage: RunCoverage, { cwd, verbose }: { cwd: string; verbose: boolean }): string {
  return coverageText(coverage, { verbose, columns: process.stdout.columns, pathOf: (file) => shownPath(cwd, join(coverage.base, file)) });
}

export interface TextOptions extends Places {
  verbose: boolean;
}

export function oneClassText({ classes: [r], seedRecords, coverage }: TestReport, options: TextOptions): string[] {
  const { methods, className, status, compileProblem } = r!;
  const debugOf = (m: MethodSummary) => (m.debug ? [debugBlock(m.debug, '      ')] : []);
  const passed = methods.filter((m) => m.outcome === 'Pass');
  const out = ['', ` ${pc.bold(className)}`, ''];
  for (const m of passed) out.push(ends(` ${sym.pass} ${m.name}`, `${pc.dim(duration(m.ms))} `, reportWidth()), ...leftOutLines(m, '   '), ...debugOf(m));
  if (passed.length) out.push('');
  if (status === 'empty') out.push(` ${pc.dim('This class has no test methods.')}`, '');
  for (const m of methods.filter((x) => x.outcome === 'Fail')) out.push(m.notImplemented ? stopBlock(m, options.cwd) : failureBlock(m, options), ...leftOutLines(m, '   '), ...debugOf(m));
  if (!seedRecords && methods.some((m) => m.seeAllData)) {
    out.push(...wrapped("SeeAllData=true tests ran against an empty org. To give them the org's data, export it as <SObject>.csv files and pass --seed <dir>.", ' ', pc.yellow), '');
  }
  return [...out, ...(compileProblem === null ? [] : compileErrorLines([r!], options, [])), ...(coverage ? [coverageBlock(coverage, options), ''] : [])];
}

const NAMES_SHOWN = 8;

const namesOf = (names: string[], all: boolean): string => (all || names.length <= NAMES_SHOWN ? names.join(', ') : `${names.slice(0, NAMES_SHOWN).join(', ')} and ${names.length - NAMES_SHOWN} more`);

function compileErrorLines(results: readonly ClassResult[], { cwd, verbose }: TextOptions, explained: readonly string[]): string[] {
  const stopped = new Map<string, string[]>();
  for (const r of results) {
    if (explained.includes(r.className)) continue;
    const problems = r.status === 'compile-error' ? [r.compileProblem ?? ''] : r.methods.filter(isCompileError).map((m) => m.message!.replace(COMPILE_ERROR, ''));
    for (const problem of new Set(problems)) stopped.set(problem, [...(stopped.get(problem) ?? []), r.className]);
  }
  const blocks = [...stopped].sort(([, a], [, b]) => b.length - a.length);
  return blocks.flatMap(([problem, names]) => {
    const place = placeIn(problem, cwd);
    return [` ${sym.fail} ${pc.bold('Compile error')}`, ...wrapped(place ? withoutPlace(problem) : problem, '   ', pc.red), ...(place ? [`   ${linkOf(place)}`] : []), ...wrapped(`stops ${counted(names.length, 'test class', 'test classes')}: ${namesOf(names, verbose)}`, '   ', pc.dim), ''];
  });
}

const TOP = 5;

function setupLines({ summary: { setup } }: TestReport, { verbose }: TextOptions): string[] {
  if (!setup.length) return [];
  const shown = setup.slice(0, verbose ? undefined : TOP);
  return [
    ` ${pc.bold('Setup')}  ${pc.dim('your project lacks something these tests need')}`,
    ...shown.flatMap(({ problem, fix, stops }) => [...wrapped(problem, '   ', pc.yellow), ...wrapped(`Fix: ${fix}`, '   '), ...wrapped(`stops ${counted(stops.length, 'test class', 'test classes')}: ${namesOf(stops, verbose)}`, '   ', pc.dim), '']),
    ...(setup.length > shown.length ? [pc.dim(`   ${setup.length - shown.length} more with --verbose`), ''] : []),
  ];
}

export function gapLines({ summary }: Pick<TestReport, 'summary'>, verbose: boolean): string[] {
  const gaps = summary.gaps.filter((g) => g.kind === 'gap').sort((a, b) => b.methods - a.methods);
  if (!gaps.length) return [];
  const shown = gaps.slice(0, verbose ? undefined : TOP);
  const width = String(shown[0]!.methods).length;
  return [
    '',
    ` ${pc.bold('Gaps')}  ${pc.dim('Napex does not support these yet. They fail the run unless --allow-gaps is on')}`,
    ...shown.flatMap((g) => [`   ${counted(g.methods, 'test').padStart(width + 6)}  ${g.feature}  ${pc.dim(g.classes === 1 ? g.example : `${g.example} and ${g.classes - 1} more`)}`, ...(g.canLeaveOut ? [`${' '.repeat(width + 11)}${pc.dim(wayPast(g.canLeaveOut))}`] : [])]),
    ...(gaps.length > shown.length ? [pc.dim(`   ${gaps.length - shown.length} more with --verbose`)] : []),
  ];
}

export function leftOutBlock({ classes }: Pick<TestReport, 'classes'>, verbose: boolean): string[] {
  const testsOf = new Map<string, string[]>();
  for (const r of classes) for (const m of r.methods) for (const what of m.leftOut ?? []) testsOf.set(what, [...(testsOf.get(what) ?? []), `${r.className}.${m.name}`]);
  if (!testsOf.size) return [];
  return [
    '',
    ` ${pc.bold('Left out')}  ${pc.dim('an org would have started these, so these tests prove less')}`,
    ...[...testsOf].flatMap(([what, tests]) => [`   ${pc.yellow(what)}`, ...wrapped(`${counted(tests.length, 'test')}: ${namesOf(tests, verbose)}`, '     ', pc.dim)]),
  ];
}

export function warningLines(warnings: readonly string[], verbose: boolean): string[] {
  const casesOf = new Map<string, string[]>();
  for (const warning of new Set(warnings)) {
    const [, about, why] = /^(.*?): (.*)$/s.exec(warning) ?? [, warning, ''];
    casesOf.set(why!, [...(casesOf.get(why!) ?? []), about!]);
  }
  if (!casesOf.size) return [];
  if (!verbose) return ['', pc.dim(` ${counted(new Set(warnings).size, 'warning')}, shown with --verbose`)];
  const blocks = [...casesOf].flatMap(([why, cases]) => {
    return [...cases.flatMap((about) => wrapped(about, '   ', pc.yellow)), ...(why ? wrapped(why, '     ', pc.dim) : []), ''];
  });
  return ['', ` ${pc.bold('Warnings')}`, ...blocks];
}

const placeOf = (at: string): string => at.replace(/^.*\//, '');

const row = (g: CensusGap): string => ` ${String(g.methods).padStart(5)} ${String(g.only).padStart(5)}  ${g.feature}  ${pc.dim(placeOf(g.example))}`;

function censusText(report: CensusReport, top = 25): string {
  const out = [` ${pc.bold('gap census')}  ${report.blocked} of ${report.methods} methods ran past a Gap; a method that did is never a pass`];
  const table = (title: string, gaps: CensusGap[]) => {
    out.push('', ` ${pc.bold(title)} ${pc.dim(`${gaps.length}, methods blocked / methods it alone blocks`)}`);
    if (!gaps.length) out.push(pc.dim('   none'));
    for (const g of gaps.slice(0, top)) out.push(row(g));
    if (gaps.length > top) out.push(pc.dim(`   ... ${gaps.length - top} more (--json lists them all)`));
  };
  table('platform Gaps', report.gaps);
  table('missing project data', report.projectData);
  if (report.compileErrors.length) {
    out.push('', ` ${pc.bold('classes that did not compile')} ${pc.dim(`${report.compileErrors.length}, classes stopped`)}`);
    for (const c of report.compileErrors.slice(0, top)) out.push(` ${String(c.classes).padStart(5)}        ${c.problem}`);
  }
  return out.join('\n');
}

function coveringNote({ units, uncovered }: Covering): string {
  const covered = units.filter((u) => !uncovered.includes(u));
  return [
    ...(uncovered.length ? [pc.yellow(` No test class names ${uncovered.join(', ')}: nothing ran for ${uncovered.length === 1 ? 'it' : 'them'}.`)] : []),
    pc.dim(` ${covered.length ? `Only the test classes that name ${covered.join(', ')} ran. ` : ''}The full check is ${FULL_CHECK}.`),
  ].join('\n');
}

export function severalClassesText(report: TestReport, options: TextOptions): string[] {
  const { covering, census, coverage, classes, summary } = report;
  return [
    ...compileErrorLines(classes, options, summary.setup.flatMap((s) => s.stops)),
    ...setupLines(report, options),
    ...(census ? [censusText(census), ''] : []),
    ...(coverage ? [coverageBlock(coverage, options), ''] : []),
    ...(covering ? [coveringNote(covering), ''] : []),
  ];
}
