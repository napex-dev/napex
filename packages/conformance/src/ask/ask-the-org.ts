// Asking a scratch org many questions at once, with Napex's own answer to each beside the org's. It writes no case: `keep` turns the questions into cases for the recorder.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LockOptions } from '@napex/project';
import { setClock } from '@napex/apex-model';
import { CASES_DIR, type Case } from '../case.ts';
import { newCase } from '../kinds.ts';
import { runtimeForCase } from '../local/case-runtime.ts';
import { cleanOrg } from '../record/clean-org.ts';
import { NO_LOG_LEFT, parseDebugLog } from '../record/record.ts';
import { recordingUser } from '../record/recording-user.ts';
import { referenceTerms } from '../record/reference-org.ts';
import { inPoolTurn, openPool, OtherOrgError, poolAliases } from '../scratch-orgs/pool.ts';
import { openScratchOrg, runAnonymousIn, type ScratchOrg } from '../scratch-orgs/scratch-org.ts';
import { DEFAULT_VARIANT } from '../scratch-orgs/variants.ts';
import { maskIds } from '../script-case.ts';
import { answersOf, runsOf, textOf, type Answer, type AskedRun } from './packed-runs.ts';
import { blockOf, reads, writes } from './question.ts';

export interface Asked {
  question: string;
  org: string;
  napex: string;
  agrees: boolean;
}

interface AskRequest {
  questions: string[];
  setup?: string;
  targetOrg?: string;
  pool?: string[];
  open?: (alias: string) => Promise<ScratchOrg>;
  lock?: LockOptions;
}

const masked = (text: string): string => maskIds({ debug: [{ line: 0, level: 'DEBUG', message: text }], exception: null }).debug[0]!.message;

async function askedIn(org: ScratchOrg, questions: string[], setup?: string): Promise<Map<string, Answer>> {
  const user = recordingUser(org);
  const readsRecords = questions.some((q) => writes(q) || reads(q));
  const [terms] = await Promise.all([referenceTerms(org), user.rest(), ...(readsRecords ? [cleanOrg(org, 'before the questions')] : [])]);
  const run = async (script: string): Promise<AskedRun> => {
    const r = await runAnonymousIn(org, script);
    if (r.log.startsWith(NO_LOG_LEFT)) throw new OtherOrgError(`${org.targetOrg} has reached its daily limit of debug logs`);
    if (!r.compiled) return { refused: { message: r.compileProblem, line: r.line }, debug: [] };
    return terms.inReference({ debug: parseDebugLog(r.log).map((d) => d.message), ...(!r.success && { stopped: r.exceptionMessage }) });
  };
  try {
    return await answersOf(questions, run, setup);
  } finally {
    if (questions.some(writes)) await cleanOrg(org, 'after the questions');
  }
}

async function orgAnswers({ questions, setup, targetOrg, pool = poolAliases(), open = openScratchOrg, lock }: AskRequest): Promise<Map<string, Answer>> {
  let orgs = targetOrg ? [await open(targetOrg)] : await openPool(pool, open, () => {});
  for (;;) {
    let used!: ScratchOrg;
    try {
      return await inPoolTurn(orgs, (org) => askedIn((used = org), questions, setup), lock);
    } catch (err) {
      orgs = orgs.filter((o) => o !== used);
      if (!(err instanceof OtherOrgError) || !orgs.length) throw err;
    }
  }
}

const LOCAL: Case = { kind: 'script', id: 'ask', path: join(CASES_DIR, 'ask.apex'), expectedPath: '', variant: DEFAULT_VARIANT, switched: [] };
const RUNS_AT = Date.UTC(2026, 11, 22, 9);

async function napexAnswers(questions: string[], setup?: string): Promise<Map<string, Answer>> {
  const restoreClock = setClock(RUNS_AT);
  const run = async (script: string): Promise<AskedRun> => {
    const r = runtimeForCase(LOCAL, CASES_DIR).runAnonymous(script, 'ask');
    if (r.notImplemented) return { debug: [], gap: r.notImplemented };
    if (!r.compiled) return { refused: { message: r.compileProblem ?? '', line: null }, debug: [] };
    return { debug: r.debug.map((d) => d.message), ...(r.exception && { stopped: `${r.exception.type}: ${r.exception.message}` }) };
  };
  try {
    const each = await Promise.all(questions.map(async (q) => [...(await answersOf([q], run, setup))]));
    return new Map(each.flat());
  } finally {
    restoreClock();
  }
}

export async function ask(request: AskRequest): Promise<Asked[]> {
  const [org, napex] = await Promise.all([orgAnswers(request), napexAnswers(request.questions, request.setup)]);
  return request.questions.map((question) => {
    const [o, n] = [textOf(org.get(question)!), textOf(napex.get(question)!)];
    return { question, org: o, napex: n, agrees: masked(o) === masked(n) };
  });
}

export function keep(asked: Asked[], area: string, slug: string, setup = '', dir = CASES_DIR): { kept: string[]; left: string[] } {
  const ends = ({ org }: Asked) => /^(?:does not compile|stops the transaction): /m.test(org);
  const questions = asked.filter((a) => !ends(a)).map((a) => a.question);
  const kept = runsOf(questions).map((run, i) => {
    const id = newCase(dir, area, i ? `${slug}-${i + 1}` : slug);
    writeFileSync(join(dir, id), `${[`// ${slug.replace(/-/g, ' ')}`, ...(setup ? [setup] : []), ...run.map(blockOf)].join('\n')}\n`);
    return id;
  });
  return { kept, left: asked.filter(ends).map((a) => a.question) };
}
