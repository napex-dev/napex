// Asks a judge (an org or Napex) which probes compile. An error can hide the others of its class, so a probe counts as accepted only in a class that compiles, and the rest are asked again in ever smaller classes.

import type { CompileProblem } from '../recordings.ts';
import { groupedBy } from './by.ts';

export interface Answer {
  refused: string | null;
  alone?: true;
}

export interface Unit {
  name: string;
  body: string;
}

type Judge = (units: Unit[]) => Promise<Map<string, CompileProblem[]>> | Map<string, CompileProblem[]>;

export interface Asked {
  form: 'method' | 'class';
  text: string;
}

const SIZES = [200, 25, 5, 1];

const chunks = <T>(all: T[], size: number): T[][] => Array.from({ length: Math.ceil(all.length / size) }, (_, i) => all.slice(i * size, (i + 1) * size));

export const methodsClass = (name: string, methods: string[]): string => `public class ${name} {\n${methods.map((text, i) => `  ${text.replace(/\bm\(/, `m${i}(`)}`).join('\n')}\n}`;

export const wholeClass = (name: string, text: string): string => text.replaceAll('{C}', name);

const joined = (problems: CompileProblem[], name: string, lines: boolean): string =>
  [...new Set(problems.map((p) => `${lines && p.line ? `${p.line}: ` : ''}${p.message.replaceAll(name, '{C}')}`))].sort().join(' and ');

export async function settle(probes: readonly Asked[], judge: Judge, prefix = 'Sb_Hunt'): Promise<Map<string, Answer>> {
  const answers = new Map<string, Answer>();
  let pending = probes.filter((p) => p.form === 'method').map((p) => p.text);
  const classes = probes.filter((p) => p.form === 'class').map((p) => p.text);
  let n = 0;
  for (const [round, size] of SIZES.entries()) {
    const whole = (round ? [] : classes).map((text) => ({ text, name: `${prefix}${n++}` }));
    const groups = chunks(pending, size).map((methods) => ({ methods, name: `${prefix}${n++}` }));
    if (!whole.length && !groups.length) continue;
    const found = await judge([...whole.map(({ text, name }) => ({ name, body: wholeClass(name, text) })), ...groups.map(({ methods, name }) => ({ name, body: methodsClass(name, methods) }))]);
    for (const { text, name } of whole) answers.set(text, { refused: joined(found.get(name) ?? [], name, text.includes('\n')) || null, alone: true });
    pending = [];
    for (const { methods, name } of groups) {
      const problems = found.get(name) ?? [];
      const at = groupedBy(problems, (p) => (size === 1 ? 0 : (p.line ?? 0) - 2));
      const trusted = size === 1 || at.size > 1;
      for (const [i, text] of methods.entries()) {
        const own = at.get(i);
        if (!problems.length) answers.set(text, { refused: null });
        else if (own && trusted) answers.set(text, { refused: joined(own, name, false), ...(size === 1 && { alone: true }) });
        else pending.push(text);
      }
    }
  }
  return answers;
}
