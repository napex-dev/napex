// Terminal output of a test run, written from its result: one class in full, or a line per class and what they add up to.

import { join } from 'node:path';
import pc from 'picocolors';
import { FULL_CHECK, type CensusGap, type CensusReport, type ClassResult, type Covering, type RunCoverage, type TestReport } from '@napex/project/testing';
import { debugBlock, header, sym, testBlock } from '../../format.ts';
import { shownPath } from '../../shownpath.ts';
import { coverageText } from './coveragetext.ts';

const ms = (n: number) => pc.dim(n < 1000 ? `${n} ms` : `${(n / 1000).toFixed(1)} s`);

const ACCESS_DENIED = /Access to entity '|fields being inaccessible|insufficient access rights on object/;

export function accessHint({ classes }: Pick<TestReport, 'classes'>): string | undefined {
  if (!classes.some((c) => c.methods.some((m) => m.message && ACCESS_DENIED.test(m.message)))) return undefined;
  return pc.yellow(` A test failed for lack of access. The running user holds only the permissions it is given: assign the permission sets the tests need with --assign-perms <set,set> or --assign-psg <group>, or wrap the code in System.runAs.`);
}

const tally = (pass: number, fail: number, gaps: number) => [pc.green(`${pass} pass`), fail ? pc.red(`${fail} fail`) : pc.dim('0 fail'), gaps ? pc.yellow(`${gaps} not implemented`) : pc.dim('0 not implemented')].join(pc.dim(' · '));

function countsOf(r: ClassResult): [pass: number, fail: number, gaps: number] {
  const failed = r.methods.filter((m) => m.outcome === 'Fail').length;
  const gaps = r.methods.filter((m) => m.notImplemented).length;
  return [r.methods.length - failed, failed - gaps, gaps];
}

export function classLine(r: ClassResult): string {
  const symbol = { pass: sym.pass, fail: sym.fail, 'compile-error': sym.fail, crash: sym.fail, 'not-implemented': sym.todo, empty: sym.none }[r.status];
  const detail =
    r.status === 'crash'
      ? pc.red(`crashed: ${r.error?.message ?? ''}`)
      : r.status === 'compile-error'
        ? pc.red(`compile error: ${r.compileProblem ?? ''}`)
        : r.status === 'empty'
          ? pc.dim('no test methods')
          : tally(...countsOf(r));
  return ` ${symbol} ${r.className}  ${detail}  ${ms(r.ms)}`;
}

export function methodLines(r: ClassResult): string[] {
  const out = r.methods.flatMap((m) => {
    const trace = m.debug?.filter((d) => d.level === 'TRACE') ?? [];
    return [
      ...(m.outcome === 'Fail' ? [`     ${m.notImplemented ? sym.todo : sym.fail} ${m.name}  ${pc.dim(m.notImplemented ?? m.message ?? '')}`] : trace.length ? [`     ${sym.pass} ${m.name}`] : []),
      ...(trace.length ? [debugBlock(trace, '        ')] : []),
    ];
  });
  if (r.error) out.push(...r.error.frames.map((f) => `     ${pc.dim(f)}`));
  return out;
}

function coverageBlock(coverage: RunCoverage, { cwd, verbose }: { cwd: string; verbose: boolean }): string {
  return coverageText(coverage, { verbose, columns: process.stdout.columns, pathOf: (file) => shownPath(cwd, join(coverage.base, file)) });
}

export interface TextOptions {
  cwd: string;
  verbose: boolean;
}

export function oneClassText({ classes: [r], summary, seedRecords, coverage }: TestReport, options: TextOptions): { out: string[]; hint?: string } {
  const out = [header('test', `${r!.className}  ${r!.methods.length} methods`)];
  if (r!.status === 'compile-error') out.push(` ${sym.fail} ${pc.red('compile error')} ${pc.dim(r!.compileProblem ?? '')}`);
  for (const m of r!.methods) {
    out.push(testBlock([m], ' '));
    if (m.debug) out.push(debugBlock(m.debug, '      '));
  }
  out.push(`\n ${tally(...countsOf(r!))}  ${pc.dim(`${summary.ms} ms`)}`);
  const hint = accessHint({ classes: [r!] });
  if (!seedRecords && r!.methods.some((m) => m.seeAllData)) {
    out.push(pc.yellow(`\n SeeAllData=true tests ran against an empty org. To give them the org's data, export it as <SObject>.csv files and pass --seed <dir>.`));
  }
  if (coverage) out.push(`\n${coverageBlock(coverage, options)}`);
  return { out, hint };
}

function summaryBlock({ summary: s }: TestReport, gaps: TestReport['summary']['gaps'], top = 15): string {
  const lines = [
    '',
    ` ${pc.bold(`${s.passing}/${s.classes} classes fully passing`)}` +
      pc.dim(` · ${s.failing} failing · ${s.notImplemented} blocked by gaps · ${s.empty} without tests · ${s.compileErrors} compile errors · ${s.crashed} crashed`),
    ` methods: ${tally(s.methods.pass, s.methods.fail, s.methods.notImplemented)}  ${ms(s.ms)}`,
  ];
  if (gaps.length) {
    lines.push('', ` ${pc.bold('top gaps')} ${pc.dim('(classes blocked · methods)')}`);
    for (const g of gaps.slice(0, top)) lines.push(`  ${String(g.classes).padStart(4)} ${pc.dim(String(g.methods).padStart(5))}  ${g.feature}`);
    if (gaps.length > top) lines.push(pc.dim(`  ... ${gaps.length - top} more (--json)`));
  }
  return lines.join('\n');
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

function compileErrorLines(results: ClassResult[]): string[] {
  const stopped = new Map<string, string[]>();
  for (const r of results) {
    if (r.status !== 'compile-error') continue;
    const problem = r.compileProblem ?? '';
    stopped.set(problem, [...(stopped.get(problem) ?? []), r.className]);
  }
  return [...stopped].flatMap(([problem, names]) => [
    ` ${sym.fail} ${pc.red(`compile error: ${problem}`)}`,
    pc.dim(`     stops ${names.length} test class${names.length === 1 ? '' : 'es'}: ${names.join(', ')}`),
  ]);
}

function coveringNote({ units, uncovered }: Covering): string {
  const covered = units.filter((u) => !uncovered.includes(u));
  return [
    ...(uncovered.length ? [pc.yellow(` No test class names ${uncovered.join(', ')}: nothing ran for ${uncovered.length === 1 ? 'it' : 'them'}.`)] : []),
    pc.dim(` ${covered.length ? `Only the test classes that name ${covered.join(', ')} ran. ` : ''}The full check is ${FULL_CHECK}.`),
  ].join('\n');
}

export function severalClassesText(report: TestReport, options: TextOptions): string[] {
  const { covering, census, coverage, classes } = report;
  const gaps = covering ? report.summary.gaps.filter((g) => !g.feature.startsWith('compile error: ')) : report.summary.gaps;
  return [
    ...(covering ? compileErrorLines(classes) : []),
    summaryBlock(report, gaps) + (census ? `\n\n${censusText(census)}` : ''),
    ...(coverage ? [`\n${coverageBlock(coverage, options)}`] : []),
    ...(covering ? [`\n${coveringNote(covering)}`] : []),
  ];
}
