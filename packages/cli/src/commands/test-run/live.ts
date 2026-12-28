// The live area of `napex test` in a terminal: a progress bar, the counts so far and what runs now. It is redrawn in place, and gone when the run ends.

import type logUpdate from 'log-update';
import pc from 'picocolors';
import type { ClassResult, Opened } from '@napex/project/testing';
import { countsLine, duration, ends, reportWidth, tallyOf, type Tally } from './testreport.ts';

const FRAMES = [...'⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'];
const TICK = 80;

export interface Live {
  opened(run: Opened): void;
  started(target: string): void;
  done(result: ClassResult): void;
  above(print: () => void): void;
  stop(): void;
}

export const noLive: Live = { opened() {}, started() {}, done() {}, above: (print) => print(), stop() {} };

export interface Progress {
  classes: Opened['classes'];
  running: ReadonlyMap<string, number>;
  done: ReadonlySet<string>;
}

export function shareDone({ classes, running, done }: Progress, now: number): number {
  const known = classes.flatMap((c) => (c.expectedMs === undefined ? [] : [c.expectedMs]));
  const typical = known.length ? known.reduce((sum, ms) => sum + ms, 0) / known.length : 1;
  let whole = 0;
  let past = 0;
  for (const { target, expectedMs } of classes) {
    const ms = Math.max(1, expectedMs ?? typical);
    const since = running.get(target);
    whole += ms;
    past += done.has(target) ? ms : since === undefined || !known.length ? 0 : Math.min(ms * 0.95, now - since);
  }
  return whole ? past / whole : 0;
}

export function barOf(share: number, width: number): string {
  const full = Math.round(share * width);
  return pc.green('━'.repeat(full)) + pc.dim('─'.repeat(width - full));
}

function startLive(area: typeof logUpdate): Live {
  const start = performance.now();
  const running = new Map<string, number>();
  const done = new Set<string>();
  const results: ClassResult[] = [];
  let tally: Tally = tallyOf(results);
  let run: Opened | undefined;
  let share = 0;

  const frame = (): string => {
    const now = performance.now();
    const width = reportWidth();
    const spin = pc.cyan(FRAMES[Math.floor(now / TICK) % FRAMES.length]!);
    const took = `${pc.dim(duration(now - start))} `;
    const [longest, ...others] = running.keys();
    const current = longest ? ` ${spin} ${pc.dim(`${longest}${others.length ? `  +${others.length}` : ''}`)}` : '';
    if (!run) return `\n ${spin} ${pc.dim('opening the project')}`;
    if (run.classes.length === 1) return `\n${ends(current, took, width)}`;
    share = Math.max(share, shareDone({ classes: run.classes, running, done }, now));
    return [` ${barOf(share, width - 9)}  ${`${Math.floor(share * 100)}%`.padStart(4)}`, ends(` ${countsLine(tally)}`, took, width), '', current].join('\n');
  };
  const draw = () => area(frame());
  const timer = setInterval(draw, TICK);
  timer.unref();
  draw();
  return {
    opened(opened) {
      run = opened;
      draw();
    },
    started(target) {
      running.set(target, performance.now());
      if (run?.workers === 1) draw();
    },
    done(result) {
      running.delete(result.target);
      done.add(result.target);
      results.push(result);
      tally = tallyOf(results);
      if (run?.workers === 1) draw();
    },
    above(print) {
      area.clear();
      print();
      draw();
    },
    stop() {
      clearInterval(timer);
      area.clear();
      area.done();
    },
  };
}

export async function liveInTerminal(): Promise<Live> {
  if (!process.stdout.isTTY || process.env.CI || process.env.TERM === 'dumb') return noLive;
  return startLive((await import('log-update')).default);
}
