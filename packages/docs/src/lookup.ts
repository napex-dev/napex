// Looking a name up in the docs index: a member, a class, a topic, or the sections whose text has the words. What the docs do not say is part of the answer.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DocsError, docsRoot, versionOf, type DocsIndex, type MemberEntry, type TopicEntry } from './build.ts';
import { namespaceOf, typeNameOf } from './members.ts';

export interface OpenedIndex {
  dir: string;
  index: DocsIndex;
}

/** A documented Apex type and its members. */
export interface TypeDoc {
  namespace: string;
  name: string;
  topic: TopicEntry;
  members: MemberEntry[];
}

export interface TextHit {
  topic: TopicEntry;
  /** The line of the file with most of the words. */
  line: number;
  text: string;
}

export type Answer =
  | { found: 'member'; members: MemberEntry[] }
  | { found: 'type'; types: TypeDoc[] }
  /** The type is documented and the member is not. `mentions` are lines of the type's own text with the name: an enum's value stands in a table. `elsewhere` are members of that name on other types: the reference documents an inherited member on the parent only. */
  | { found: 'type-only'; type: TypeDoc; member: string; mentions: TextHit[]; elsewhere: MemberEntry[] }
  /** The type is not in the reference (`Account.getErrors`), but other types document a member of that name. */
  | { found: 'elsewhere'; member: string; elsewhere: MemberEntry[] }
  | { found: 'topic'; topics: TopicEntry[] }
  | { found: 'text'; hits: TextHit[]; total: number }
  | { found: 'nothing' };

/** The index of the newest release built on this machine. */
export function openDocs(): OpenedIndex {
  const root = docsRoot();
  const built = existsSync(root) ? readdirSync(root).filter((n) => versionOf(n) !== null && existsSync(join(root, n, 'index.json'))) : [];
  const newest = built.sort((a, b) => versionOf(b)! - versionOf(a)!)[0];
  if (!newest) throw new DocsError('the docs index is not built on this machine: run `napex docs build` once');
  const dir = join(root, newest);
  return { dir, index: JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as DocsIndex };
}

/** ConnectApi repeats many names of the core classes, so it comes last. */
const rank = (namespace: string): number => (namespace === 'System' ? 0 : namespace === 'ConnectApi' ? 2 : 1);

/** Whether `query` names `full` from its end: `string.abbreviate` names `system.string.abbreviate`. */
const names = (full: string, query: string): boolean => full === query || full.endsWith(`.${query}`);

function typesNamed(index: DocsIndex, query: string): TypeDoc[] {
  return index.topics
    .flatMap((topic) => {
      const name = topic.guide === 'salesforce_apex_reference_guide' ? typeNameOf(topic.title) : null;
      const namespace = name && namespaceOf(topic);
      return name && namespace && names(`${namespace}.${name}`.toLowerCase(), query) ? [{ namespace, name, topic, members: index.members.filter((m) => m.namespace === namespace && m.className === name) }] : [];
    })
    .sort((a, b) => rank(a.namespace) - rank(b.namespace));
}

const wordsOf = (s: string): string[] => s.toLowerCase().match(/[\w.]+/g) ?? [];

/** Sections by the share of the query's words in their text; each hit is the section's best line. */
function searchText({ dir, index }: OpenedIndex, words: string[]): TextHit[] {
  const byFile = new Map<string, TopicEntry[]>();
  for (const t of index.topics) if (!t.inside) byFile.set(t.file, [...(byFile.get(t.file) ?? []), t]);
  const hits: (TextHit & { score: number })[] = [];
  for (const [file, own] of byFile) {
    const text = readFileSync(join(dir, file), 'utf8');
    const lower = text.toLowerCase();
    if (!words.every((w) => lower.includes(w))) continue;
    const lines = text.split('\n');
    for (const topic of own) {
      const section = lines.slice(topic.line - 1, topic.end);
      const low = section.map((l) => l.toLowerCase());
      if (!words.every((w) => low.some((l) => l.includes(w)))) continue;
      const count = (l: string) => words.filter((w) => l.includes(w)).length;
      let best = 0;
      low.forEach((l, i) => {
        if (count(l) > count(low[best]!)) best = i;
      });
      // All the words on one line, then in the title, then a short section.
      const score = count(low[best]!) * 10 + words.filter((w) => topic.title.toLowerCase().includes(w)).length * 5 - Math.log10(section.length + 1);
      hits.push({ topic, line: topic.line + best, text: section[best]!.trim(), score });
    }
  }
  return hits.sort((a, b) => b.score - a.score).map(({ score, ...hit }) => hit);
}

const MAX_HITS = 10;

/** The lines of a type's file that have `word`; an enum value's own table row comes first. */
function mentionsIn(dir: string, topic: TopicEntry, word: string): TextHit[] {
  const whole = new RegExp(`(?<!\\w)${word}(?!\\w)`, 'i');
  const isRow = (h: TextHit) => h.text.toLowerCase().startsWith(`| ${word} |`);
  return readFileSync(join(dir, topic.file), 'utf8')
    .split('\n')
    .flatMap((text, i) => (whole.test(text) ? [{ topic, line: i + 1, text: text.trim() }] : []))
    .sort((a, b) => Number(isRow(b)) - Number(isRow(a)))
    .slice(0, MAX_HITS);
}

/** The overloads whose parameter types the query lists, `valueOf(Integer)`; all of them where it lists none, or none fits. */
function overloadsOf(members: MemberEntry[], query: string): MemberEntry[] {
  const list = /\(([^)]+)\)/.exec(query)?.[1]?.replace(/\s+/g, '').toLowerCase();
  const fitting = list ? members.filter((m) => m.params?.map((p) => p.type.replace(/\s+/g, '').toLowerCase()).join(',') === list) : [];
  return fitting.length ? fitting : members;
}

/** What the docs say about `query`: `String.abbreviate`, `Database.SaveResult`, `order of execution`. `textOnly` skips the names and searches the text. */
export function lookup(opened: OpenedIndex, query: string, { textOnly = false } = {}): Answer {
  const { index } = opened;
  const words = wordsOf(query);
  if (!words.length) return { found: 'nothing' };
  // `String.abbreviate(Integer)` and `String.abbreviate()` ask for the member.
  const name = query.trim().toLowerCase().replace(/\(.*$/, '');
  if (!textOnly) {
    if (/^[\w.]+$/.test(name)) {
      const types = typesNamed(index, name);
      if (types.length) return { found: 'type', types };
      const members = index.members.filter((m) => names(`${m.namespace}.${m.className}.${m.name}`.toLowerCase(), name)).sort((a, b) => rank(a.namespace) - rank(b.namespace));
      if (members.length) return { found: 'member', members: overloadsOf(members, query) };
      const dot = name.lastIndexOf('.');
      if (dot > 0) {
        const type = typesNamed(index, name.slice(0, dot))[0];
        const member = name.slice(dot + 1);
        // The type's own namespace first: a parent type stands in it.
        const near = (m: MemberEntry) => (m.namespace === type?.namespace ? -1 : rank(m.namespace));
        const elsewhere = index.members
          .filter((m) => m.name.toLowerCase() === member)
          .sort((a, b) => near(a) - near(b))
          .slice(0, MAX_HITS);
        if (type) return { found: 'type-only', type, member, mentions: mentionsIn(opened.dir, type.topic, member), elsewhere };
        if (elsewhere.length) return { found: 'elsewhere', member, elsewhere };
      }
    }
    const exact = index.topics.filter((t) => t.title.toLowerCase() === query.trim().toLowerCase());
    const topics = exact.length ? exact : words.length > 1 ? index.topics.filter((t) => words.every((w) => wordsOf(t.title).includes(w))) : [];
    if (topics.length) return { found: 'topic', topics };
  }
  const hits = searchText(opened, words);
  return hits.length ? { found: 'text', hits: hits.slice(0, MAX_HITS), total: hits.length } : { found: 'nothing' };
}

/** The Markdown of a section. */
export function sectionText(dir: string, at: { file: string; line: number; end: number }): string[] {
  return readFileSync(join(dir, at.file), 'utf8').split('\n').slice(at.line - 1, at.end);
}
