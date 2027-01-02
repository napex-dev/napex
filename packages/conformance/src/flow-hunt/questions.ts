// Every question of the hunt with its key, which changes when anything the org was given for it changes, and what the org has to hold for it.

import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { problemsOf } from '../flows/flow-problems.ts';
import { metadataOf, xmlOf } from '../flows/flow-xml.ts';
import { everyAsk, neededClasses, neededMetadata, type Metadata } from './ask.ts';
import { HELPER } from './test-classes.ts';

export interface Needed {
  flows: ReadonlyMap<string, string>;
  classes: ReadonlyMap<string, string>;
  metadata: ReadonlyMap<string, Metadata>;
}

export interface Question {
  ticket: number;
  flow: string;
  run: string;
  code: string;
  xml: string;
  key: string;
  needed: Needed;
}

const mentions = (texts: readonly string[], name: string) => texts.some((text) => new RegExp(`\\b${name}\\b`).test(text));

export function neededBy(own: readonly string[], all: Needed): Needed {
  const texts = [...own];
  const found = { flows: new Map<string, string>(), classes: new Map<string, string>(), metadata: new Map<string, Metadata>() };
  for (let before = -1; before !== texts.length; ) {
    before = texts.length;
    for (const kind of ['flows', 'classes'] as const)
      for (const [name, text] of all[kind]) if (!found[kind].has(name) && mentions(texts, name)) (found[kind].set(name, text), texts.push(text));
    for (const [name, one] of all.metadata) if (!found.metadata.has(name) && mentions(texts, name)) (found.metadata.set(name, one), texts.push(one.xml));
  }
  return found;
}

const sorted = <T>(all: ReadonlyMap<string, T>, textOf: (one: T) => string) => [...all].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, one]) => textOf(one));

const keyOf = (code: string, xml: string, { flows, classes, metadata }: Needed): string =>
  createHash('sha256')
    .update(JSON.stringify([HELPER, code, xml, sorted(flows, String), sorted(classes, String), sorted(metadata, (one) => one.xml)]))
    .digest('hex')
    .slice(0, 16);

export const nameOf = ({ ticket, flow, run }: Pick<Question, 'ticket' | 'flow' | 'run'>): string => `${flow.replace(new RegExp(`^Hq_${ticket}_`), '')}/${run}`;

export async function readQuestions(): Promise<{ questions: Question[]; problems: string[] }> {
  const folder = new URL('./questions/', import.meta.url);
  for (const file of readdirSync(folder).sort()) await import(new URL(file, folder).href);
  const problems: string[] = [];
  const written = everyAsk().map((one) => {
    const node = metadataOf(one.spec);
    const found = problemsOf(node).filter((problem) => !(one.sharedNames && / is taken: /.test(problem)));
    problems.push(...found.map((problem) => `${one.spec.name}: ${problem}`));
    return { ...one, name: one.spec.name, xml: xmlOf(node) };
  });
  const all: Needed = {
    flows: new Map(written.filter((one) => one.child).map((one) => [one.name, one.xml])),
    classes: neededClasses(),
    metadata: new Map(neededMetadata().map((one) => [one.member, one])),
  };
  const questions = written.flatMap(({ ticket, name, xml, runs }) => {
    const codes = Object.entries(runs);
    const needed = neededBy([xml, ...Object.values(runs)], all);
    return codes.map(([run, code]): Question => ({ ticket, flow: name, run, code, xml, key: keyOf(code, xml, needed), needed }));
  });
  return { questions, problems };
}
