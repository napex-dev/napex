// Runs answered questions through Napex, from the same flows and the same Apex, at the moment the org was asked, and says how each answer compares.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { builtInClasses } from '@napex/apex-classes';
import { runtimeFactory, type Runtime, type TestMethodResult } from '@napex/apex-interpreter';
import { setClock, type SObjectDescribe } from '@napex/apex-model';
import { CheckCache } from '@napex/apex-type-checker';
import { readSetupRecords } from '@napex/org/records';
import { connectedPorts, readLabels } from '@napex/project';
import { diskTree, eventProcessesOf, flowDefinitionsUnder, processesOf, recordFlowsOf, type FlowDefinition } from '@napex/schema';
import { CASES_DIR } from '../case.ts';
import { groupedBy } from '../hunt/by.ts';
import { SCRATCH_USER } from '../local/case-runtime.ts';
import { ORG_SOURCE_DIR, scratchSchema } from '../local/schema.ts';
import { DEFAULT_VARIANT } from '../scratch-orgs/variants.ts';
import type { Answer } from './answers.ts';
import { neededTogether } from './chunks.ts';
import { compared, type Compared } from './compare.ts';
import type { Question } from './questions.ts';
import { CLASS_API_VERSION, HELPER, HELPER_NAME, methodOf, testClass } from './test-classes.ts';

const RUN = 'Hq_Run';

type OrgTypes = ReturnType<typeof scratchSchema>['org'];

function flowsOf(questions: readonly Question[]): ReadonlyMap<string, FlowDefinition> {
  const dir = mkdtempSync(join(tmpdir(), 'napex-flow-hunt-'));
  try {
    mkdirSync(join(dir, 'flows'));
    for (const [name, xml] of [...neededTogether(questions).flows, ...questions.map((q) => [q.flow, q.xml] as const)]) writeFileSync(join(dir, 'flows', `${name}.flow-meta.xml`), xml);
    return flowDefinitionsUnder(diskTree(dir));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const byLowerName = <T>(all: ReadonlyMap<string, T>) => new Map([...all].map(([name, own]) => [name.toLowerCase(), own]));

function startingFlows(types: OrgTypes, hunted: ReadonlyMap<string, FlowDefinition>): OrgTypes {
  const [recordFlows, processes] = [byLowerName(recordFlowsOf(hunted)), byLowerName(processesOf(hunted))];
  if (eventProcessesOf(hunted).size) throw new Error('a question has a process of a platform event, which the flow hunt does not start');
  const made = new WeakMap<SObjectDescribe, SObjectDescribe>();
  const started = (one: SObjectDescribe | undefined): SObjectDescribe | undefined => {
    const [flows, acting] = [recordFlows.get(one?.name.toLowerCase() ?? ''), processes.get(one?.name.toLowerCase() ?? '')];
    if (!one || (!flows && !acting)) return one;
    const known = made.get(one) ?? { ...one, ...(flows && { recordFlows: [...(one.recordFlows ?? []), ...flows] }), ...(acting && { processes: [...(one.processes ?? []), ...acting] }) };
    made.set(one, known);
    return known;
  };
  return { ...types, sobject: (...asked) => started(types.sobject(...asked)), sobjectByKeyPrefix: (prefix) => started(types.sobjectByKeyPrefix(prefix)) };
}

function runtimesFor(questions: readonly Question[]): () => Runtime {
  const org = diskTree(ORG_SOURCE_DIR);
  const hunted = flowsOf(questions);
  const schema = scratchSchema(DEFAULT_VARIANT, CASES_DIR);
  const orgTypes = startingFlows(schema.org, hunted);
  const notifications = [...neededTogether(questions).metadata.values()].filter((one) => one.type === 'CustomNotificationType');
  const rows = notifications.map(({ member }, i) => ({ Id: `0ML00000000000${i + 1}GAA`, DeveloperName: member, MasterLabel: member.replaceAll('_', ' '), CustomNotifTypeName: member, Desktop: true, Mobile: true }));
  const added = rows.length ? readSetupRecords([{ sobject: 'CustomNotificationType', rows }], (name) => orgTypes.sobject(name)).records : [];
  return runtimeFactory({ nativeClasses: builtInClasses, orgTypes, setupData: [...schema.setup, ...added], user: SCRATCH_USER, labels: readLabels([{ tree: org }]), ...connectedPorts(new Map([...flowDefinitionsUnder(org), ...hunted])), heap: 'strict', checkCache: new CheckCache() });
}

function resultsOf(runtimes: () => Runtime, questions: readonly Question[]): (TestMethodResult | Error)[] {
  try {
    const runtime = runtimes();
    const methods = questions.map((q, i) => methodOf(`q${i}`, q.flow, q.code));
    for (const [name, body] of [[HELPER_NAME, HELPER], ...neededTogether(questions).classes, [RUN, testClass(RUN, methods)]] as const) runtime.loadClass(body, `${name}.cls`, undefined, CLASS_API_VERSION);
    const ran = runtime.runTests(RUN);
    if (!ran.compiled) throw new Error(`does not compile: ${ran.compileProblem}`);
    const made = new Map(ran.methods.map((m) => [m.name.toLowerCase(), m]));
    return questions.map((_, i) => made.get(`q${i}`) ?? new Error('Napex gave no result'));
  } catch (error) {
    if (questions.length === 1) return [error as Error];
    return questions.flatMap((q) => resultsOf(runtimes, [q]));
  }
}

export function askNapex(answers: ReadonlyMap<Question, Answer>): Compared[] {
  const said = [...answers].flatMap(([question, answer]) => ('said' in answer ? [{ question, ...answer }] : []));
  if (!said.length) return [];
  const runtimes = runtimesFor(said.map((one) => one.question));
  return [...groupedBy(said, (one) => `${one.question.flow} ${one.asked}`).values()].flatMap((own) => {
    const restoreClock = setClock(Date.parse(own[0]!.asked));
    try {
      const results = resultsOf(runtimes, own.map((one) => one.question));
      return own.map((one, i) => compared(one.question, one.said, results[i]!));
    } finally {
      restoreClock();
    }
  });
}
