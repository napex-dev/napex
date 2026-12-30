// Asks scratch orgs of the pool: each free org takes the next chunk, deploys it so that a refused flow keeps its reason and stops no other, runs its test classes and removes everything at the end.

import { setTimeout as delay } from 'node:timers/promises';
import type { CompileProblem } from '../recordings.ts';
import { deployAccepted, PendingDeployError, removeMembers } from '../scratch-orgs/deploy.ts';
import { inPoolTurn } from '../scratch-orgs/pool.ts';
import { runTestClassIn, type ScratchOrg } from '../scratch-orgs/scratch-org.ts';
import type { Answer } from './answers.ts';
import { classesPackage, chunksOf, neededTogether, packageOfChunk, testClassesOf, type Chunk, type TestClass } from './chunks.ts';
import type { Question } from './questions.ts';
import { HELPER_NAME, methodAtLine, saidIn } from './test-classes.ts';

const MOST_PENDING_MS = 6_000;
const REST_MS = 20_000;
const LOCKED = /ORG_ADMIN_LOCKED|UNABLE_TO_LOCK/;
const LOCKED_TRIES = 60;
const LOCKED_WAIT_MS = 400;
const HUNTED = "LIKE 'Hq\\_%'";

type Given = Map<Question, Answer>;

const textOf = (problems: readonly CompileProblem[]) => problems.map((p) => p.message).join(' | ');

async function whenUnlocked<T>(work: () => Promise<T>): Promise<T> {
  for (let tries = 1; ; tries++) {
    try {
      return await work();
    } catch (error) {
      if (tries > LOCKED_TRIES || !LOCKED.test((error as Error).message)) throw error;
      await delay(LOCKED_WAIT_MS);
    }
  }
}

function withoutRefused(classes: readonly TestClass[], problems: ReadonlyMap<string, CompileProblem[]>, given: Given): TestClass[] {
  const asked = new Date().toISOString();
  return classes.flatMap(({ name, questions }) => {
    const own = problems.get(name);
    if (!own) return [];
    const refused = new Map<Question, string>();
    for (const problem of own) {
      const q = questions[methodAtLine(problem.line ?? 0)];
      if (!q) throw new Error(`the org refuses ${name} for a reason outside its questions: ${problem.message}`);
      refused.set(q, `does not compile: ${problem.message}`);
    }
    for (const [q, reason] of refused) given.set(q, { asked, refused: reason });
    return [{ name, questions: questions.filter((q) => !refused.has(q)) }];
  });
}

export async function askChunk(org: ScratchOrg, chunk: Chunk, mostPendingMs?: number): Promise<Given> {
  const given: Given = new Map();
  let classes = testClassesOf(chunk);
  const problems = await deployAccepted(org, packageOfChunk(chunk, classes), mostPendingMs);
  const needed = neededTogether(chunk.questions);
  for (const name of [HELPER_NAME, ...needed.classes.keys(), ...needed.flows.keys(), ...needed.metadata.keys()])
    if (problems.has(name)) throw new Error(`the org refuses ${name}, which questions need: ${textOf(problems.get(name)!)}`);
  const asked = new Date().toISOString();
  for (const q of chunk.questions) if (problems.has(q.flow)) given.set(q, { asked, refused: textOf(problems.get(q.flow)!) });
  for (let broken = withoutRefused(classes, problems, given); broken.length; ) {
    classes = [...classes.filter((one) => !broken.some((b) => b.name === one.name)), ...broken.filter((b) => b.questions.length)];
    const again = broken.filter((b) => b.questions.length);
    if (!again.length) break;
    broken = withoutRefused(again, await deployAccepted(org, classesPackage(again)), given);
  }
  for (const { name, questions } of classes) {
    const ran = new Date().toISOString();
    const results = new Map((await whenUnlocked(() => runTestClassIn(org, name))).map((r) => [r.name.toLowerCase(), r]));
    for (const [i, q] of questions.entries()) {
      const result = results.get(`q${i}`);
      if (!given.has(q) && result) given.set(q, { asked: ran, said: saidIn(result.message ?? '') });
    }
  }
  return given;
}

const recordsOf = async <T>(org: ScratchOrg, soql: string): Promise<T[]> => ((await org.rest(`/tooling/query?q=${encodeURIComponent(soql)}`)) as { records: T[] }).records;

export async function cleanOrg(org: ScratchOrg): Promise<{ removed: number; left: string[] }> {
  const definitions = await recordsOf<{ DeveloperName: string; ActiveVersionId: string | null }>(org, `SELECT DeveloperName, ActiveVersionId FROM FlowDefinition WHERE DeveloperName ${HUNTED}`);
  const active = definitions.filter((d) => d.ActiveVersionId).map((d) => d.DeveloperName);
  const inactive = '<?xml version="1.0" encoding="UTF-8"?>\n<FlowDefinition xmlns="http://soap.sforce.com/2006/04/metadata"><activeVersionNumber>0</activeVersionNumber></FlowDefinition>';
  if (active.length) await deployAccepted(org, { members: { FlowDefinition: active }, files: new Map(active.map((n) => [`flowDefinitions/${n}.flowDefinition`, inactive])) });
  const flows = async () => (await recordsOf<{ VersionNumber: number; Definition: { DeveloperName: string } }>(org, `SELECT VersionNumber, Definition.DeveloperName FROM Flow WHERE Definition.DeveloperName ${HUNTED}`)).map((f) => `${f.Definition.DeveloperName}-${f.VersionNumber}`);
  const classes = async () => (await recordsOf<{ Name: string }>(org, `SELECT Name FROM ApexClass WHERE Name ${HUNTED} AND NamespacePrefix = null`)).map((c) => c.Name);
  const notifications = async () => (await recordsOf<{ DeveloperName: string }>(org, `SELECT DeveloperName FROM CustomNotificationType WHERE DeveloperName ${HUNTED}`)).map((n) => n.DeveloperName);
  const versions = await flows();
  if (versions.length) await removeMembers(org, { Flow: versions });
  const [held, types] = [await classes(), await notifications()];
  if (held.length || types.length) await removeMembers(org, { ApexClass: held, CustomNotificationType: types });
  return { removed: versions.length + held.length + types.length, left: [...(await flows()), ...(await classes()), ...(await notifications())] };
}

export interface AskEvents {
  log(line: string): void;
  answered(given: Given): void;
}

interface PoolOptions {
  mostPendingMs?: number;
  restMs?: number;
  lockDir?: string;
}

export async function askPool(pool: readonly ScratchOrg[], questions: readonly Question[], { log, answered }: AskEvents, { mostPendingMs = MOST_PENDING_MS, restMs = REST_MS, lockDir }: PoolOptions = {}): Promise<string[]> {
  const chunks = chunksOf(questions);
  const queue = [...chunks];
  let resting = 0;
  const failures: string[] = [];
  let open = chunks.length;

  const work = async (org: ScratchOrg): Promise<void> => {
    let used = false;
    try {
      for (let chunk = queue.shift(); chunk; chunk = queue.shift()) {
        const began = Date.now();
        used = true;
        try {
          const given = await askChunk(org, chunk, resting < pool.length - 1 ? mostPendingMs : undefined);
          answered(given);
          open--;
          log(`${org.targetOrg}: chunk ${chunk.id + 1} of ${chunks.length}, ${given.size} answers in ${((Date.now() - began) / 1000).toFixed(1)}s`);
        } catch (error) {
          if (!(error instanceof PendingDeployError)) {
            open--;
            failures.push(`chunk ${chunk.id + 1} in ${org.targetOrg}: ${(error as Error).message}`);
            continue;
          }
          queue.unshift(chunk);
          log(`${error.message}: it rests, and chunk ${chunk.id + 1} goes to another org`);
          resting++;
          for (const until = Date.now() + restMs; open > 0 && Date.now() < until; ) await delay(Math.min(restMs, LOCKED_WAIT_MS));
          resting--;
        }
      }
    } finally {
      if (used) {
        const { removed, left } = await cleanOrg(org).catch((error: Error) => ({ removed: 0, left: [error.message] }));
        log(`${org.targetOrg}: removed ${removed} flows and classes${left.length ? `, but ${left.length} stay: npm run -s flow-hunt -- clean` : ''}`);
      }
    }
  };

  const worker = async (): Promise<void> => {
    while (open > 0) {
      if (queue.length) await inPoolTurn([...pool], work, { ...(lockDir && { dir: lockDir }), onWait: () => log('every org of the pool is busy: waiting') });
      else await delay(LOCKED_WAIT_MS);
    }
  };
  await Promise.all(Array.from({ length: Math.min(pool.length, chunks.length) }, worker));
  return failures;
}
