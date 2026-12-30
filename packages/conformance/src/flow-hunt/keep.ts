// What a ticket keeps in git: the org's answers as its recording, and the open questions, those Napex answers differently today.

import { groupedBy } from '../hunt/by.ts';
import { answersTo, keptTickets, readKept, writeKept, type AnswerFolders, type Kept } from './answers.ts';
import { askNapex } from './ask-napex.ts';
import { KINDS, type Compared, type Kind } from './compare.ts';
import { nameOf, type Question } from './questions.ts';

const openOf = (all: readonly Compared[]): Record<string, Kind> => Object.fromEntries(all.filter((one) => one.kind !== 'same').map((one) => [nameOf(one.question), one.kind]));

export function keep(questions: readonly Question[], folders: AnswerFolders): { ticket: number; answers: number; open: number }[] {
  const answers = answersTo(questions, folders);
  const unasked = questions.filter((q) => !answers.has(q));
  if (unasked.length) throw new Error(`the org has not answered ${unasked.length} questions: ${unasked.slice(0, 5).map((q) => `${q.flow}/${q.run}`).join(', ')}`);
  const byTicket = groupedBy(askNapex(answers), (one) => one.question.ticket);
  return [...groupedBy(questions, (q) => q.ticket)].map(([ticket, own]) => {
    const kept: Kept = { open: openOf(byTicket.get(ticket) ?? []), answers: Object.fromEntries(own.map((q) => [nameOf(q), { key: q.key, ...answers.get(q)! }])) };
    writeKept(ticket, kept, folders);
    return { ticket, answers: own.length, open: Object.keys(kept.open).length };
  });
}

interface Standing {
  ticket: number;
  name: string;
  listed: Kind;
  is: Kind;
}

function standingOf(questions: readonly Question[], folders: AnswerFolders): { changed: string[]; standings: Standing[] } {
  const changed: string[] = [];
  const settled = new Map<Question, Kept['answers'][string]>();
  const kept = new Map(keptTickets(folders).map((ticket) => [ticket, readKept(ticket, folders)!]));
  for (const [ticket, { answers }] of kept) {
    const own = new Map(questions.filter((q) => q.ticket === ticket).map((q) => [nameOf(q), q]));
    for (const [name, q] of own) {
      const answer = answers[name];
      if (answer?.key === q.key) settled.set(q, answer);
      else changed.push(`#${ticket} ${name}: ${answer ? 'has changed since' : 'is newer than'} the kept answers`);
    }
    for (const name of Object.keys(answers)) if (!own.has(name)) changed.push(`#${ticket} ${name}: is no question any more`);
  }
  const apart = [...groupedBy(settled, ([q]) => q.ticket).values()].flatMap((own) => askNapex(new Map(own)));
  const standings = apart.map(({ question, kind }) => ({ ticket: question.ticket, name: nameOf(question), listed: kept.get(question.ticket)!.open[nameOf(question)] ?? 'same', is: kind }));
  return { changed, standings };
}

const lineOf = ({ ticket, name, listed, is }: Standing): string => `#${ticket} ${name}: is "${is}" and is kept as "${listed}"`;

export function keptProblems(questions: readonly Question[], folders: AnswerFolders): string[] {
  const { changed, standings } = standingOf(questions, folders);
  return [...changed, ...standings.filter((one) => one.is !== one.listed).map(lineOf)];
}

const isWorse = ({ listed, is }: Standing): boolean => KINDS.indexOf(is) > KINDS.indexOf(listed);

export function settle(questions: readonly Question[], folders: AnswerFolders): { better: number; worse: string[] } {
  const { changed, standings } = standingOf(questions, folders);
  const moved = standings.filter((one) => one.is !== one.listed);
  const better = moved.filter((one) => !isWorse(one));
  for (const [ticket, own] of groupedBy(better, (one) => one.ticket)) {
    const kept = readKept(ticket, folders)!;
    const now = new Map(own.map((one) => [one.name, one.is]));
    const open = Object.entries(kept.open).map(([name, kind]) => [name, now.get(name) ?? kind] as const);
    writeKept(ticket, { ...kept, open: Object.fromEntries(open.filter(([, kind]) => kind !== 'same')) }, folders);
  }
  return { better: better.length, worse: [...changed, ...moved.filter(isWorse).map(lineOf)] };
}
