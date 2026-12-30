// Where the org's answers stay: each one by the key of its question in the user cache, and those a ticket keeps in `packages/conformance/flow-answers/`, with the questions Napex still answers differently.

import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson, writeJson } from '../case.ts';
import { groupedBy } from '../hunt/by.ts';
import type { Kind } from './compare.ts';
import { nameOf, type Question } from './questions.ts';

export type Answer = { asked: string } & ({ said: string } | { refused: string });

export interface Kept {
  open: Record<string, Kind>;
  answers: Record<string, { key: string } & Answer>;
}

export interface AnswerFolders {
  cache: string;
  kept: string;
}

export const answerFolders = (): AnswerFolders => ({
  cache: join(process.env.NAPEX_CACHE_DIR ?? join(homedir(), '.cache', 'napex'), 'flow-hunt', 'answers'),
  kept: fileURLToPath(new URL('../../flow-answers', import.meta.url)),
});

const fileOf = (folder: string, ticket: number) => join(folder, `${ticket}.json`);

export const readKept = (ticket: number, { kept }: AnswerFolders): Kept | undefined => readJson<Kept>(fileOf(kept, ticket));

export const keptTickets = ({ kept }: AnswerFolders): number[] => (existsSync(kept) ? readdirSync(kept).map((f) => Number.parseInt(f, 10)).sort((a, b) => a - b) : []);

export function writeKept(ticket: number, kept: Kept, folders: AnswerFolders): void {
  mkdirSync(folders.kept, { recursive: true });
  writeJson(fileOf(folders.kept, ticket), kept);
}

export function cacheAnswers(given: ReadonlyMap<Question, Answer>, { cache }: AnswerFolders): void {
  for (const [ticket, own] of groupedBy(given, ([q]) => q.ticket)) {
    const file = fileOf(cache, ticket);
    mkdirSync(dirname(file), { recursive: true });
    writeJson(file, { ...readJson<Record<string, Answer>>(file), ...Object.fromEntries(own.map(([q, answer]) => [q.key, answer])) });
  }
}

export function answersTo(questions: readonly Question[], folders: AnswerFolders): Map<Question, Answer> {
  const found = new Map<Question, Answer>();
  for (const [ticket, own] of groupedBy(questions, (q) => q.ticket)) {
    const kept = readKept(ticket, folders)?.answers ?? {};
    const cached = readJson<Record<string, Answer>>(fileOf(folders.cache, ticket)) ?? {};
    for (const q of own) {
      const { key, ...held } = kept[nameOf(q)] ?? { key: '' };
      const both = [cached[q.key], key === q.key ? (held as Answer) : undefined].filter((one) => one !== undefined);
      const newest = both.sort((a, b) => b.asked.localeCompare(a.asked))[0];
      if (newest) found.set(q, newest);
    }
  }
  return found;
}
