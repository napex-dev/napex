// Terminal output of coverage (docs/explanation/design/coverage.md): a row for each class and trigger with its uncovered lines, and the verdict on a minimum.

import pc from 'picocolors';
import type { Coverage, CoverageTotal, UnitCoverage, Verdict } from '@napex/project/testing';
import { sym } from '../../format.ts';

export interface CoverageTextOptions {
  verbose?: boolean;
  columns?: number;
  pathOf?: (file: string) => string;
}

const TOP = 15;

const DEPLOY_MINIMUM = 75;

const colorOf = (percent: number) => (percent < DEPLOY_MINIMUM ? pc.red : pc.green);

const percentText = (percent: number) => `${percent.toFixed(1)}%`;

function rangesOf(counts: ReadonlyMap<number, number>): string[] {
  const ranges: [from: number, to: number][] = [];
  let open = false;
  for (const [line, count] of counts) {
    if (!count) {
      if (open) ranges.at(-1)![1] = line;
      else ranges.push([line, line]);
    }
    open = !count;
  }
  return ranges.map(([from, to]) => (from === to ? `${from}` : `${from}-${to}`));
}

function cutRanges(ranges: string[], width: number): string {
  const whole = ranges.join(', ');
  if (whole.length <= width) return whole;
  const cut = (shown: number) => `${ranges.slice(0, shown).join(', ')}, +${ranges.length - shown} more`;
  let shown = 1;
  while (shown < ranges.length - 1 && cut(shown + 1).length <= width) shown++;
  return ranges.length > 1 ? cut(shown) : whole;
}

function wrapRanges(ranges: string[], width: number): string[] {
  const lines: string[] = [];
  ranges.forEach((range, i) => {
    const item = i < ranges.length - 1 ? `${range},` : range;
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + item.length <= width) lines[lines.length - 1] = `${last} ${item}`;
    else lines.push(item);
  });
  return lines;
}

function unitRows(coverage: Coverage, shown: UnitCoverage[], { verbose, columns = 80, pathOf = (file) => file }: CoverageTextOptions): string[] {
  const countsOf = (u: UnitCoverage) => `${u.covered}/${u.lines}`;
  const countWidth = Math.max(5, ...shown.map((u) => countsOf(u).length));
  const nameWidth = Math.max(0, ...shown.map((u) => u.name.length));
  const indent = ' '.repeat(1 + 6 + 2 + countWidth + 2);
  const beside = shown.every((u) => indent.length + nameWidth + 2 + pathOf(u.file).length <= columns);
  const label = 'uncovered ';
  const width = columns - indent.length - label.length;
  return shown.flatMap((u) => {
    const head = ` ${colorOf(u.percent)(percentText(u.percent).padStart(6))}  ${pc.dim(countsOf(u).padStart(countWidth))}  `;
    const rows = beside ? [`${head}${u.name.padEnd(nameWidth)}  ${pc.dim(pathOf(u.file))}`] : [`${head}${u.name}`, `${indent}${pc.dim(pathOf(u.file))}`];
    const ranges = rangesOf(coverage.counts.get(u.file)!);
    if (!ranges.length) return rows;
    const listed = verbose ? wrapRanges(ranges, width) : [cutRanges(ranges, width)];
    return [...rows, ...listed.map((text, i) => `${indent}${pc.dim(i ? ' '.repeat(label.length) : label)}${text}`)];
  });
}

function headline({ report, asked }: Coverage): string {
  const head = ` ${pc.bold('coverage')}`;
  const { total, units } = report;
  if (!units.length) return `${head}  ${pc.dim(asked === 'tests' ? 'the tests ran no line of a class or trigger' : 'no lines to cover')}`;
  if (!total || (asked === 'covering' && units.length === 1)) return head;
  const of = units.length === 1 ? 'class or trigger' : 'classes and triggers';
  return `${head}  ${colorOf(total.percent)(percentText(total.percent))} of lines ${pc.dim(`(${total.covered} of ${total.lines})`)} in ${units.length} ${of}`;
}

export function verdictLine({ minimum, passed, more }: Verdict, { percent, lines }: CoverageTotal, uncounted: readonly string[] = []): string {
  if (uncounted.length) {
    const why = `${uncounted.join(', ')} ${uncounted.length === 1 ? 'does' : 'do'} not parse and cannot be counted`;
    return ` ${sym.fail} ${pc.red(`coverage does not meet the minimum of ${minimum}%: ${why}`)}`;
  }
  if (!lines) return ` ${sym.todo} ${pc.yellow(`no lines to cover, so the minimum of ${minimum}% was not checked`)}`;
  if (passed) return ` ${sym.pass} coverage ${percentText(percent)} meets the minimum of ${minimum}%`;
  return ` ${sym.fail} ${pc.red(`coverage ${percentText(percent)} is below the minimum of ${minimum}%: cover ${more} more line${more === 1 ? '' : 's'}`)}`;
}

export function coverageText(coverage: Coverage, options: CoverageTextOptions = {}): string {
  const { units } = coverage.report;
  const top = coverage.asked === 'all' && !options.verbose;
  const shown = top ? units.filter((u) => u.uncovered.length).slice(0, TOP) : units;
  const out = [headline(coverage), ...unitRows(coverage, shown, options)];
  if (shown.length < units.length) {
    const full = units.filter((u) => !u.uncovered.length).length;
    const more = units.length - full - shown.length;
    const rest = [more ? `${more} more with uncovered lines` : '', full ? `${full} fully covered` : ''].filter(Boolean).join(', ');
    out.push(pc.dim(`  ${shown.length ? '... ' : ''}${rest} (--verbose lists all)`));
  }
  return [...out, ...cannotName(coverage), ...readsLower(coverage)].join('\n');
}

function cannotName({ report }: Coverage): string[] {
  return report.units.flatMap(({ name, unnamed }) => {
    if (!unnamed) return [];
    const pairs = unnamed.map(([stored, one]) => `${stored} and ${one}`).join(', ');
    return [` ${sym.todo} ${pc.yellow(`${name} lines ${pairs}: the org leaves one line of each such increment uncovered, not always the same one`)}`];
  });
}

function readsLower({ report: { stoppedAtGap, crashedOrNotCompiled } }: Coverage): string[] {
  const why = [
    stoppedAtGap ? `${stoppedAtGap} method${stoppedAtGap === 1 ? '' : 's'} stopped at a Gap` : '',
    crashedOrNotCompiled ? `${crashedOrNotCompiled} test class${crashedOrNotCompiled === 1 ? '' : 'es'} crashed or did not compile` : '',
  ].filter(Boolean);
  return why.length ? [` ${sym.todo} ${pc.yellow(`${why.join(' and ')}: coverage reads lower than it is`)}`] : [];
}
