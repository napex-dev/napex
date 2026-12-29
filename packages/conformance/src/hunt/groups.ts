// Turns thousands of answers into a few lines: what the org says for each combination of a template's slots, and the differences of one cause as one group.

import { groupedBy } from './by.ts';
import type { Probe } from './grid.ts';

const LINE = 220;

const cut = (text: string, most = LINE): string => (text.length > most ? `${text.slice(0, most)}… (${text.length} characters)` : text);

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const replaceWord = (text: string, word: string, by: string): string => text.replace(new RegExp(`(?<!\\w)${escaped(word).replace(/ /g, ' ?')}(?!\\w)`, 'g'), () => by);

export function patternOf(message: string, line: string, slots: Record<string, string> = {}): string {
  const last = message.split(' and ').map((part) => part.trim().split('\n').at(-1)!).join(' and ');
  const bySlot = Object.entries(slots).filter(([, value]) => /\w\w/.test(value)).sort(([, a], [, b]) => b.length - a.length).reduce((text, [slot, value]) => replaceWord(text, value, `{${slot}}`), last);
  const names = [...new Set(line.match(/[A-Z][\w.]*(<[\w., <>]*>)?|'[^']*'|\bp?\d[\w.]*/g))].sort((a, b) => b.length - a.length);
  return names.reduce((text, name) => replaceWord(text, name, '…'), bySlot).replace(/[\w.]+\.…/g, '…').replace(/…(, …)+/g, '…');
}

interface Cell {
  slots: Record<string, string>;
  answer: string;
}

function described(slots: string[], cells: Cell[], above: Record<string, string>, indent: string): string[] {
  const [slot, ...rest] = slots;
  if (!slot) return [`${indent}${cut(cells[0]!.answer)}`];
  const same = (value: string) => Object.entries(above).find(([, v]) => v === value)?.[0];
  const groups = new Map<string, { values: string[]; child: string[] }>();
  for (const [value, own] of groupedBy(cells, (c) => c.slots[slot]!)) {
    const child = described(rest, own, { ...above, [slot]: value }, `${indent}  `);
    const key = child.join('\n');
    const group = groups.get(key) ?? { values: [], child };
    const twin = same(value);
    group.values.push(twin ? `(same as ${twin})` : value);
    groups.set(key, group);
  }
  return [...groups.values()].flatMap(({ values, child }) => {
    const shown = `${indent}${slot} = ${groups.size === 1 && values.length > 1 ? `any of ${values.length}` : values.sort().join(' | ')}`;
    return rest.length ? [shown, ...child] : [`${shown}  →  ${child[0]!.trim()}`];
  });
}

export function ruleOf(cells: Cell[]): string[] {
  return described(Object.keys(cells[0]?.slots ?? {}), cells, {}, '  ');
}

export type Kind = 'agree' | 'napexRefusesWrongly' | 'napexMisses' | 'otherText' | 'gap';

const KINDS: Record<Exclude<Kind, 'agree'>, string> = {
  napexRefusesWrongly: 'ONLY NAPEX REFUSES',
  napexMisses: 'only the org refuses',
  otherText: 'another text',
  gap: 'Napex has a Gap',
};

export interface Compared extends Pick<Probe, 'text'>, Partial<Pick<Probe, 'template' | 'slots'>> {
  kind: Kind;
  org?: string | null;
  napex?: string | null;
}

export interface DifferenceGroup {
  kind: Exclude<Kind, 'agree'>;
  template?: string;
  org: string;
  napex: string;
  probes: Compared[];
}

const answerIn = (message: string | null | undefined, { text, slots }: Compared): string => (message ? patternOf(message, text, slots) : 'compiles');

export function differenceGroups(compared: readonly Compared[]): DifferenceGroup[] {
  const groups = new Map<string, DifferenceGroup>();
  for (const probe of compared) {
    if (probe.kind === 'agree') continue;
    const [org, napex] = [answerIn(probe.org, probe), answerIn(probe.napex, probe)];
    const key = JSON.stringify([probe.kind, probe.template, org, napex]);
    const group = groups.get(key) ?? { kind: probe.kind, template: probe.template, org, napex, probes: [] };
    group.probes.push(probe);
    groups.set(key, group);
  }
  const rank = Object.keys(KINDS);
  return [...groups.values()].sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind) || b.probes.length - a.probes.length);
}

export function shownGroups(groups: DifferenceGroup[], most = 15): string[] {
  const lines = groups.slice(0, most).flatMap(({ kind, template, org, napex, probes }, i) => {
    const slots = Object.keys(probes[0]!.slots ?? {}).map((slot) => {
      const values = [...new Set(probes.map((p) => p.slots![slot]!))];
      return `     ${slot}: ${cut(values.join(' | '), 160)}`;
    });
    return [`${i + 1}. ${probes.length} × ${KINDS[kind]}${template ? `, ${template}` : ''}`, `     org:   ${cut(org)}`, `     napex: ${cut(napex)}`, ...(slots.length ? slots : [`     e.g.   ${cut(probes[0]!.text.replace(/\s+/g, ' '))}`])];
  });
  return groups.length > most ? [...lines, `… and ${groups.length - most} smaller groups`] : lines;
}
