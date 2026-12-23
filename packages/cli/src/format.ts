// Human-readable terminal output. Colors switch off automatically when output
// is not a TTY or NO_COLOR is set (picocolors), so piped output stays plain.

import pc from 'picocolors';
import type { Outcome, Recording } from '@napex/conformance';
import type { Gap } from '@napex/project';
import type { GapScan } from './gapscan.ts';
import { slashed } from '@napex/mirror';
import type { Loc } from '@napex/parser';
import type { DebugLine, RunResult, TestMethodResult } from '@napex/runtime';

export const sym = {
  pass: pc.green('✓'),
  fail: pc.red('✗'),
  todo: pc.yellow('◆'),
  none: pc.dim('○'),
  arrow: pc.cyan('▸'),
};

const ms = (n: number) => pc.dim(n < 1 ? '<1 ms' : n < 1000 ? `${Math.round(n)} ms` : `${(n / 1000).toFixed(1)} s`);

/** Debug lines as a gutter of source line numbers, like an editor. */
export function debugBlock(lines: DebugLine[], indent = '   '): string {
  if (!lines.length) return `${indent}${pc.dim('(no debug output)')}`;
  const width = Math.max(...lines.map((d) => String(d.line).length));
  return lines
    .map((d) => {
      const [first, ...rest] = d.message.split('\n');
      const gutter = pc.dim(`${String(d.line).padStart(width)} │`);
      const cont = pc.dim(`${' '.repeat(width)} │`);
      const level = d.level === 'DEBUG' ? '' : `${pc.magenta(d.level)} `;
      return [`${indent}${gutter} ${level}${first}`, ...rest.map((r) => `${indent}${cont} ${r}`)].join('\n');
    })
    .join('\n');
}

/** The one-line ending of a run: how it finished. */
export function endLine(r: RunResult | Recording, indent = ' '): string {
  if (!r.compiled) return `${indent}${sym.fail} ${pc.red('compile error')} ${pc.dim(r.compileProblem ?? '')}`;
  if ('notImplemented' in r && r.notImplemented) return `${indent}${sym.todo} ${pc.yellow(r.notImplemented)}`;
  if (r.exception) {
    const where = r.exception.line ? pc.dim(` line ${r.exception.line}`) : '';
    return `${indent}${sym.fail} ${pc.red(pc.bold(r.exception.type))}${pc.red(`: ${r.exception.message}`)}${where}`;
  }
  return `${indent}${sym.pass} ${pc.green('completed')}`;
}

/** A test class's methods: one line each, a failure's message and stack trace under it. */
export function testBlock(methods: TestMethodResult[], indent = '   '): string {
  return methods
    .map((m) => {
      const time = m.ms === undefined ? '' : `  ${ms(m.ms)}`;
      if (m.notImplemented) return `${indent}${sym.todo} ${m.name}  ${pc.yellow(m.notImplemented)}`;
      if (m.outcome === 'Pass') return `${indent}${sym.pass} ${m.name}${time}`;
      const detail = [m.message, m.stackTrace].filter(Boolean).flatMap((t) => t!.split('\n')).map((l) => `${indent}    ${pc.red(l)}`);
      return [`${indent}${sym.fail} ${pc.bold(m.name)}${time}`, ...detail].join('\n');
    })
    .join('\n');
}

export function runReport(file: string, r: RunResult, elapsed: number): string {
  return [`${sym.arrow} ${pc.bold(file)}`, debugBlock(r.debug), `${endLine(r)}  ${ms(elapsed)}`].join('\n');
}

export function outcomeLine(o: Outcome): string {
  switch (o.status) {
    case 'pass':
      return ` ${sym.pass} ${pc.dim(o.id)}  ${ms(o.ms)}${o.documented ? pc.dim('  from the docs, not recorded') : ''}`;
    case 'fail':
      return [` ${sym.fail} ${pc.bold(o.id)}`, ...o.diff.map((d) => `     ${pc.red(d)}`)].join('\n');
    case 'not-implemented':
      return ` ${sym.todo} ${o.id}  ${pc.yellow(o.feature)}`;
    case 'unrecorded':
      return ` ${sym.none} ${pc.dim(`${o.id}  not recorded`)}`;
  }
}

export function summary(outcomes: Outcome[], elapsed?: number): string {
  const n = (s: Outcome['status']) => outcomes.filter((o) => o.status === s).length;
  const documented = outcomes.filter((o) => o.documented).length;
  const parts = [
    pc.green(`${n('pass')} pass`),
    documented ? pc.dim(`${documented} checked against the docs`) : null,
    n('fail') ? pc.red(pc.bold(`${n('fail')} fail`)) : pc.dim('0 fail'),
    n('not-implemented') ? pc.yellow(`${n('not-implemented')} not implemented`) : pc.dim('0 not implemented'),
    n('unrecorded') ? pc.dim(`${n('unrecorded')} unrecorded`) : null,
  ].filter(Boolean);
  return `\n ${parts.join(pc.dim(' · '))}${elapsed === undefined ? '' : `  ${ms(elapsed)}`}`;
}

export const header = (title: string, detail: string) => `\n ${pc.bold(pc.cyan(title))}  ${pc.dim(detail)}\n`;

/** Shortens a source path to what identifies it: "classes/Foo.cls:12". */
const where = (l: Loc) => `${slashed(l.file).replace(/^.*\/(?:main\/default\/)?/, '')}:${l.line}`;

export function gapReport(scan: GapScan, all: boolean): string {
  const { root, classes, parseErrors, nativeUses } = scan;
  const byNs = new Map<string, number>();
  for (const c of classes) byNs.set(c.namespace ?? 'org', (byNs.get(c.namespace ?? 'org') ?? 0) + 1);
  const lines = [
    header('gaps', `${root ? `${root} reaches` : 'the project has'} ${classes.length} classes (${[...byNs].map(([ns, n]) => `${n} ${ns}`).join(', ')})`),
  ];
  for (const e of parseErrors) lines.push(` ${sym.fail} ${pc.red('parse error')} ${e}`);
  const section = <G extends Gap>(title: string, found: G[], columns: (g: G) => string) => {
    if (!found.length) return;
    const shown = all ? found : found.slice(0, 15);
    const width = Math.max(...shown.map((g) => g.feature.length));
    lines.push(` ${pc.bold(title)}`);
    for (const g of shown) lines.push(` ${sym.todo} ${columns(g)}  ${g.feature.padEnd(width)}  ${pc.dim(where(g.examples[0]!))}`);
    if (shown.length < found.length) lines.push(pc.dim(`   … ${found.length - shown.length} more (--all)`));
    lines.push('');
  };
  section('unsupported syntax, places', scan.gaps, (g) => String(g.count).padStart(5));
  section('missing members, test classes that use the code directly / can reach it / places', scan.missing, (g) => [g.direct, g.reached, g.count].map((x) => String(x).padStart(5)).join(' '));
  const n = scan.gaps.length + scan.missing.length;
  lines.push(` ${n ? pc.yellow(`${n} features missing`) : pc.green('0 features missing')}${pc.dim(' · ')}${parseErrors.length ? pc.red(`${parseErrors.length} parse errors`) : pc.dim('0 parse errors')}`);
  if (nativeUses.unresolved) lines.push(pc.dim(` ${nativeUses.unresolved} of the project's ${nativeUses.total} uses of native classes are on a type the checker cannot tell; \`test --census\` finds what a run meets there`));
  return lines.join('\n');
}
