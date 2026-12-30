// How an answer of the org and Napex's compare, and the differences of a ticket in groups of one cause.

import type { TestMethodResult } from '@napex/apex-interpreter';
import { groupedBy } from '../hunt/by.ts';
import { maskIds } from '../script-case.ts';
import { nameOf, type Question } from './questions.ts';
import { saidIn } from './test-classes.ts';

export const KINDS = ['same', 'gap', 'limits', 'differs', 'crash'] as const;
export type Kind = (typeof KINDS)[number];

export interface Compared {
  question: Question;
  kind: Kind;
  org: string;
  napex: string;
}

const NAMES_SHOWN = 6;
const CAUSE_WIDTH = 110;
const GAP_WIDTH = 150;

const masked = (text: string): string =>
  maskIds({ debug: [{ line: 1, level: 'DEBUG', message: text }], exception: null })
    .debug[0]!.message.replace(/\b005(?=[A-Za-z]*\d)[0-9A-Za-z]{12}\b/g, '<Id15 005>')
      .replace(/Error ID: [0-9-]+ \(-?\d+\)/g, 'Error ID: <number>')
    .trimEnd();

const withoutLimits = (text: string): string => text.split('\n').filter((line) => !line.startsWith('limits: ')).join('\n');

export function compared(question: Question, said: string, result: TestMethodResult | Error): Compared {
  const org = masked(said);
  if (result instanceof Error) return { question, kind: 'crash', org, napex: result.message };
  if (result.notImplemented) return { question, kind: 'gap', org, napex: result.notImplemented };
  const napex = masked(saidIn(result.message ?? ''));
  return { question, kind: org === napex ? 'same' : withoutLimits(org) === withoutLimits(napex) ? 'limits' : 'differs', org, napex };
}

const short = (text: string, most: number): string => {
  const line = text.replaceAll('\n', ' | ');
  return line.length > most ? `${line.slice(0, most)}…` : line;
};

function firstDifference({ org, napex }: Compared): [string, string] {
  const [theirs, ours] = [org.split('\n'), napex.split('\n')];
  const at = Math.max(0, Array.from({ length: Math.max(theirs.length, ours.length) }).findIndex((_, i) => theirs[i] !== ours[i]));
  return [theirs[at] ?? '(nothing)', ours[at] ?? '(nothing)'];
}

function causeOf(one: Compared): string {
  if (one.kind === 'gap' || one.kind === 'crash') return `${one.kind}: ${short(one.napex.replace(/flow Hq_\w+\.\w+: |Hq_\d+_\w+/g, ''), GAP_WIDTH)}`;
  const [org, napex] = firstDifference(one);
  return `${one.kind}: org ${short(org, CAUSE_WIDTH)}  napex ${short(napex, CAUSE_WIDTH)}`;
}

const alike = (cause: string): string => cause.replace(/\{"\w+":"[^"]*"\}/g, '{one field}').replace(/-?[$\d][\d.,]*/g, 'N').replace(/to (Id|String)\b/g, 'to text');

function namesOf(questions: readonly Question[]): string {
  const names = questions.map(nameOf);
  return names.length > NAMES_SHOWN ? `${names.slice(0, NAMES_SHOWN).join(', ')} and ${names.length - NAMES_SHOWN} more` : names.join(', ');
}

const largestFirst = <T>(groups: ReadonlyMap<string, T[]>): T[][] => [...groups.values()].sort((a, b) => b.length - a.length);

export function differenceLines(all: readonly Compared[]): string[] {
  const groups = largestFirst(groupedBy(all.filter((one) => one.kind !== 'same'), (one) => alike(causeOf(one))));
  return groups.flatMap((own) => [`${String(own.length).padStart(4)}x ${causeOf(own[0]!)}`, `      in ${namesOf(own.map((one) => one.question))}`]);
}

export function refusalLines(refused: ReadonlyMap<Question, string>): string[] {
  const groups = largestFirst(groupedBy([...refused].map(([q, reason]) => ({ q, reason: reason.replaceAll(q.flow, '<flow>') })), (one) => one.reason));
  return groups.flatMap((own) => [`${String(own.length).padStart(4)}x the org refuses: ${short(own[0]!.reason, GAP_WIDTH)}`, `      in ${namesOf(own.map((one) => one.q))}`]);
}
