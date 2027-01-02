// The answers of an org to many questions: packed into few anonymous runs, and a run that one question stops is asked again without it until each has its own answer.

import { OtherOrgError } from '../scratch-orgs/pool.ts';
import { needsItsOwnRun, blockOf, writes } from './question.ts';

export type Answer = { shown: string[] } | { refused: string } | { stopped: string; shown: string[] } | { gap: string };

export interface AskedRun {
  refused?: { message: string; line: number | null };
  debug: string[];
  stopped?: string;
  gap?: string;
}

export type RunScript = (script: string) => Promise<AskedRun>;

const CHARS_A_RUN = 12_000;
const QUESTIONS_A_RUN = 60;
const WRITES_A_RUN = 15;
const AT_ONCE = 8;
const MARK = '@napex-ask ';

const inTurn = (most: number) => {
  let running = 0;
  const waiting: (() => void)[] = [];
  return async <T>(work: () => Promise<T>): Promise<T> => {
    if (running >= most) await new Promise<void>((go) => waiting.push(go));
    else running++;
    try {
      return await work();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else running--;
    }
  };
};

export function runsOf(questions: string[]): string[][] {
  const runs: string[][] = [];
  const apart: string[][] = [];
  for (const kind of [questions.filter((q) => !writes(q)), questions.filter(writes)]) {
    let run: string[] = [];
    let chars = 0;
    for (const q of kind) {
      if (needsItsOwnRun(q)) {
        apart.push([q]);
        continue;
      }
      if (run.length && (run.length >= (writes(q) ? WRITES_A_RUN : QUESTIONS_A_RUN) || chars + q.length > CHARS_A_RUN)) {
        runs.push(run);
        [run, chars] = [[], 0];
      }
      run.push(q);
      chars += q.length + 120;
    }
    if (run.length) runs.push(run);
  }
  return [...runs, ...apart];
}

export function scriptOf(questions: string[], setup = ''): string {
  return [...(setup ? [setup] : []), ...questions.map((q, i) => `System.debug('${MARK}${i}'); ${blockOf(q, i)}`), `System.debug('${MARK}${questions.length}');`].join('\n');
}

function questionAt(line: number, questions: string[], setup: string): number {
  let from = setup ? setup.split('\n').length + 1 : 1;
  if (line < from) return -1;
  for (const [i, q] of questions.entries()) {
    from += q.split('\n').length;
    if (line < from) return i;
  }
  return questions.length - 1;
}

function shownBy(debug: string[]): string[][] {
  const shown: string[][] = [];
  for (const line of debug) {
    if (line.startsWith(MARK)) shown.push([]);
    else shown.at(-1)?.push(line);
  }
  return shown;
}

export async function answersOf(questions: string[], run: RunScript, setup = ''): Promise<Map<string, Answer>> {
  const answers = new Map<string, Answer>();
  const turn = inTurn(AT_ONCE);
  let failure: Error | undefined;
  const ask = async (asked: string[]): Promise<void> => {
    if (!asked.length || failure) return;
    const alone = asked.length === 1;
    const halves = (left: string[]) => Promise.all([ask(left.slice(0, Math.ceil(left.length / 2))), ask(left.slice(Math.ceil(left.length / 2)))]);
    const ran = await turn(async () => failure ?? run(scriptOf(asked, setup))).catch((err: Error) => err);
    if (ran instanceof Error) {
      if (alone || ran instanceof OtherOrgError) failure ??= ran;
      else await halves(asked);
      return;
    }
    if (ran.refused) {
      const { message, line } = ran.refused;
      const at = line === null ? 0 : questionAt(line, asked, setup);
      if (at < 0) failure ??= new Error(`the setup does not compile: ${message} (line ${line})`);
      else if (alone) answers.set(asked[0]!, { refused: message });
      else await Promise.all([ask([asked[at]!]), halves(asked.filter((_, i) => i !== at))]);
      return;
    }
    if (alone && ran.gap) {
      answers.set(asked[0]!, { gap: ran.gap });
      return;
    }
    const shown = shownBy(ran.debug);
    const ended = shown.length - 1;
    asked.slice(0, Math.max(0, ended)).forEach((q, i) => {
      if (alone || !shown[i]!.some((line) => line.startsWith('System.LimitException'))) answers.set(q, { shown: shown[i]! });
    });
    if (alone && !answers.has(asked[0]!)) answers.set(asked[0]!, { stopped: ran.stopped ?? 'ended the transaction', shown: shown[0] ?? [] });
    const unanswered = asked.filter((q) => !answers.has(q));
    if (!unanswered.length) return;
    await Promise.all([ask([unanswered[0]!]), ask(unanswered.slice(1))]);
  };
  await Promise.all(runsOf(questions).map(ask));
  if (failure) throw failure;
  return answers;
}

export function textOf(answer: Answer): string {
  if ('refused' in answer) return `does not compile: ${answer.refused}`;
  if ('gap' in answer) return `Gap: ${answer.gap}`;
  const shown = answer.shown.join('\n');
  return 'stopped' in answer ? [...(shown ? [shown] : []), `stops the transaction: ${answer.stopped}`].join('\n') : shown;
}
