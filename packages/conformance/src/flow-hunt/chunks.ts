// How the questions are shared out: chunks of flows small enough that a free org is soon back for the next one, each with its test classes and what they need.

import { groupedBy } from '../hunt/by.ts';
import { packageOf, type Package } from '../scratch-orgs/deploy.ts';
import type { Needed, Question } from './questions.ts';
import { CLASS_API_VERSION, HELPER, HELPER_NAME, methodOf, testClass } from './test-classes.ts';

const FLOWS_A_CHUNK = 30;
const METHODS_A_CLASS = 40;

export interface TestClass {
  name: string;
  questions: Question[];
}

export interface Chunk {
  id: number;
  questions: Question[];
}

export function chunksOf(questions: readonly Question[], flowsAChunk = FLOWS_A_CHUNK): Chunk[] {
  const flows = [...groupedBy(questions, (q) => q.flow).values()];
  return Array.from({ length: Math.ceil(flows.length / flowsAChunk) }, (_, id) => ({ id, questions: flows.slice(id * flowsAChunk, (id + 1) * flowsAChunk).flat() }));
}

export function testClassesOf({ id, questions }: Chunk): TestClass[] {
  return Array.from({ length: Math.ceil(questions.length / METHODS_A_CLASS) }, (_, n) => ({ name: `Hq_R${id}_${n}`, questions: questions.slice(n * METHODS_A_CLASS, (n + 1) * METHODS_A_CLASS) }));
}

const apexClass = (name: string, body: string) => ({ type: 'ApexClass' as const, name, body, apiVersion: CLASS_API_VERSION });

const sourceOf = ({ name, questions }: TestClass): string => testClass(name, questions.map((q, i) => methodOf(`q${i}`, q.flow, q.code)));

export const classesPackage = (classes: readonly TestClass[]): Package => packageOf(classes.map((one) => apexClass(one.name, sourceOf(one))));

export function neededTogether(questions: readonly Question[]): Needed {
  const all = [...new Set(questions.map((q) => q.needed))];
  return { flows: new Map(all.flatMap((n) => [...n.flows])), classes: new Map(all.flatMap((n) => [...n.classes])), metadata: new Map(all.flatMap((n) => [...n.metadata])) };
}

export function packageOfChunk({ questions }: Chunk, classes: readonly TestClass[]): Package {
  const needed = neededTogether(questions);
  const pkg = packageOf([apexClass(HELPER_NAME, HELPER), ...[...needed.classes].map(([name, body]) => apexClass(name, body)), ...classes.map((one) => apexClass(one.name, sourceOf(one)))]);
  const flows = new Map([...needed.flows, ...questions.map((q) => [q.flow, q.xml] as const)]);
  pkg.members.Flow = [...flows.keys()];
  for (const [name, xml] of flows) pkg.files.set(`flows/${name}.flow`, xml);
  for (const { path, type, member, xml } of needed.metadata.values()) {
    (pkg.members[type] ??= []).push(member);
    pkg.files.set(path, xml);
  }
  return pkg;
}
