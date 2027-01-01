// Human-readable terminal output; picocolors turns colors off when output is not a TTY or NO_COLOR is set, so piped output stays plain.
import pc from 'picocolors';
import type { Outcome, Recording, Shown, UiAnswer } from '@napex/conformance';
import { leaveOutFlag, type Leavable } from '@napex/apex-model';
import type { Gap } from '@napex/project';
import type { GapReport, ShareableGaps } from '@napex/project/check';
import { slashed } from '@napex/schema';
import type { Loc } from '@napex/apex-parser';
import type { DebugLine, RunResult, TestMethodResult } from '@napex/apex-interpreter';

export const sym = {
  pass: pc.green('✓'),
  fail: pc.red('✗'),
  todo: pc.yellow('◆'),
  none: pc.dim('○'),
  arrow: pc.cyan('▸'),
};

const ms = (n: number) => pc.dim(n < 1 ? '<1 ms' : n < 1000 ? `${Math.round(n)} ms` : `${(n / 1000).toFixed(1)} s`);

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

export const wayPast = (what: Leavable): string => `To run without it: ${leaveOutFlag(what)}`;

function endLine(r: RunResult | Recording, indent = ' '): string {
  if (!r.compiled) return `${indent}${sym.fail} ${pc.red('compile error')} ${pc.dim(r.compileProblem ?? '')}`;
  if ('notImplemented' in r && r.notImplemented) return `${indent}${sym.todo} ${pc.yellow(r.notImplemented)}`;
  if (r.exception) {
    const where = r.exception.line ? pc.dim(` line ${r.exception.line}`) : '';
    const stack = 'stackTrace' in r.exception ? `\n${pc.dim(r.exception.stackTrace as string)}` : '';
    return `${indent}${sym.fail} ${pc.red(pc.bold(r.exception.type))}${pc.red(`: ${r.exception.message}`)}${where}${stack}`;
  }
  return `${indent}${sym.pass} ${pc.green('completed')}`;
}

function answerBlock({ status, body }: UiAnswer, indent = '   '): string {
  const text = JSON.stringify(body);
  return `${indent}${status < 300 ? sym.pass : sym.fail} ${status}  ${pc.dim(text.length > 300 ? `${text.slice(0, 300)}…` : text)}`;
}

function testBlock(methods: TestMethodResult[], indent = '   '): string {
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

export function shownBlock(shown: Shown, indent = '   '): string {
  if ('tests' in shown) return testBlock(shown.tests, indent);
  if ('answer' in shown) return answerBlock(shown.answer, indent);
  if ('classes' in shown) return shown.classes.map(({ name, problem }) => `${indent}${name}: ${problem?.message ?? 'compiles'}`).join('\n');
  return [debugBlock(shown.debug, indent), ...(shown.end ? [endLine(shown.end, indent.slice(1))] : [])].join('\n');
}

export function runReport(file: string, r: RunResult, elapsed: number): string {
  return [`${sym.arrow} ${pc.bold(file)}`, debugBlock(r.debug), `${endLine(r)}  ${ms(elapsed)}`, ...(r.canLeaveOut ? [`   ${wayPast(r.canLeaveOut)}`] : [])].join('\n');
}

export function outcomeLine(o: Outcome): string {
  switch (o.status) {
    case 'pass':
      return ` ${sym.pass} ${pc.dim(o.id)}  ${ms(o.ms)}`;
    case 'fail':
      return [` ${sym.fail} ${pc.bold(o.id)}`, ...o.diff.map((d) => `     ${pc.red(d)}`)].join('\n');
    case 'not-implemented':
      return ` ${sym.todo} ${o.id}  ${pc.yellow(o.feature)}`;
    case 'unrecorded':
      return ` ${sym.none} ${pc.dim(`${o.id}  not recorded`)}`;
  }
}

export const knownGapLine = (o: Outcome): string => ` ${sym.none} ${pc.dim(`${o.id}  known gap: ${o.status}`)}`;

export function summary(outcomes: Outcome[], elapsed?: number): string {
  const n = (s: Outcome['status']) => outcomes.filter((o) => o.status === s).length;
  const parts = [
    pc.green(`${n('pass')} pass`),
    n('fail') ? pc.red(pc.bold(`${n('fail')} fail`)) : pc.dim('0 fail'),
    n('not-implemented') ? pc.yellow(`${n('not-implemented')} not implemented`) : pc.dim('0 not implemented'),
    n('unrecorded') ? pc.dim(`${n('unrecorded')} unrecorded`) : null,
  ].filter(Boolean);
  return `\n ${parts.join(pc.dim(' · '))}${elapsed === undefined ? '' : `  ${ms(elapsed)}`}`;
}

export const header = (title: string, detail: string) => `\n ${pc.bold(pc.cyan(title))}  ${pc.dim(detail)}\n`;

const where = (l: Loc) => `${slashed(l.file).replace(/^.*\/(?:main\/default\/)?/, '')}:${l.line}`;

function flowLines({ startable, built, blocked, apart }: GapReport['flows'], all: boolean): string[] {
  const rows = blocked.flatMap(({ object, event, flows }) => {
    const title = object === null ? 'autolaunched, started by Apex or a flow' : `${object}, on ${event}`;
    return flows.map(({ flow, steps }) => ({ title, flow, steps }));
  });
  const shown = all ? rows : rows.slice(0, 15);
  const lines = shown.length ? [` ${pc.bold('flows with a step that is not built, by the save or the event they stop')}`] : [];
  shown.forEach(({ title, flow, steps }, i) => {
    if (title !== shown[i - 1]?.title) lines.push(`  ${title}`);
    lines.push(...steps.map((s) => ` ${sym.todo} ${flow}${s.step ? `.${s.step}` : ''}  ${s.reason}`));
  });
  if (shown.length < rows.length) lines.push(pc.dim(`   … ${rows.length - shown.length} more (--all)`));
  if (shown.length) lines.push('');
  const others = Object.entries({ scheduled: apart.scheduled, 'screen flows': apart.screen, surveys: apart.surveys }).filter(([, names]) => names.length);
  if (!startable && !others.length) return lines;
  lines.push(` ${built} of ${startable} active flows a test can start have every step built${pc.dim('; a Gap that depends on a value only shows in a run')}`);
  if (others.length) lines.push(pc.dim(` apart: ${others.map(([kind, names]) => `${names.length} ${kind}${all ? ` (${names.join(', ')})` : ''}`).join(', ')}`));
  return lines;
}

const NEW_ISSUE = 'https://github.com/napex-dev/napex/issues/new?template=not-implemented.yml';

export function shareableReport({ napex, classes, parseErrors, flows, missing }: ShareableGaps & { napex: string }): string {
  const width = Math.max(...missing.map(({ count }) => String(count).length));
  return [
    `Napex ${napex}`,
    `${classes} classes, ${parseErrors} that do not parse`,
    ...(flows ? [`${flows.built} of ${flows.startable} active flows a test can start have every step built`] : []),
    `${missing.length} features missing${missing.length ? ', by the places that use them' : ''}`,
    ...missing.map(({ feature, count }) => `  ${String(count).padStart(width)}  ${feature}`),
  ].join('\n');
}

export function gapReport(scan: GapReport, all: boolean): string {
  const { root, classes, namespaces, parseErrors, nativeUses } = scan;
  const lines = [
    header('gaps', `${root ? `${root} reaches` : 'the project has'} ${classes} classes (${Object.entries(namespaces).map(([ns, n]) => `${n} ${ns}`).join(', ')})`),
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
  if (scan.automations.length) {
    const shown = all ? scan.automations : scan.automations.slice(0, 15);
    lines.push(` ${pc.bold('automations, which stop the save or the event that would start them')}`, ...shown.map((a) => ` ${sym.todo} ${a.feature}`));
    if (shown.length < scan.automations.length) lines.push(pc.dim(`   … ${scan.automations.length - shown.length} more (--all)`));
    lines.push('');
  }
  lines.push(...flowLines(scan.flows, all));
  const n = scan.gaps.length + scan.missing.length + scan.automations.length;
  const flows = new Set(scan.flows.blocked.flatMap((b) => b.flows.map((f) => f.flow))).size;
  const totals = [
    n ? pc.yellow(`${n} features missing`) : (flows ? pc.dim : pc.green)('0 features missing'),
    ...(flows ? [pc.yellow(`${flows} ${flows === 1 ? 'flow' : 'flows'} with a step that is not built`)] : []),
    parseErrors.length ? pc.red(`${parseErrors.length} parse errors`) : pc.dim('0 parse errors'),
  ];
  lines.push(` ${totals.join(pc.dim(' · '))}`);
  if (nativeUses.unresolved) lines.push(pc.dim(` ${nativeUses.unresolved} of the project's ${nativeUses.total} uses of native classes are on a type the checker cannot tell; \`test --census\` finds what a run meets there`));
  lines.push(pc.dim(` To tell us what is missing, paste what \`napex gaps${root ? ` ${root}` : ''} --shareable\` prints into ${NEW_ISSUE}`));
  return lines.join('\n');
}
