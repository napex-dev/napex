// A recording run: the cases shared among the free scratch orgs, recorded or compared together where they can be and else one at a time in an org fitted to each, and what happened reported as data.

import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CASES_DIR, type Case, type Outcome, type Shown } from '../case.ts';
import { casesMatching, checkCase, kindOf, listCases } from '../kinds.ts';
import type { LockHolder, LockOptions } from '@napex/project';
import { orgIoOf } from '../scratch-orgs/deploy.ts';
import { inPoolTurns, openPool, OtherOrgError, poolAliases, refuseOverEmailLimit } from '../scratch-orgs/pool.ts';
import { openScratchOrg, type ScratchOrg } from '../scratch-orgs/scratch-org.ts';
import { DEFAULT_VARIANT, prepareOrg, unswitchOrg } from '../scratch-orgs/variants.ts';
import { hasShadows, suiteClasses } from '../suite-classes.ts';
import { uiSessions } from '../uiapi/uiapi-user.ts';
import { cleanOrg } from './clean-org.ts';
import { recordingUser, restingUser } from './recording-user.ts';
import { referenceTerms } from './reference-org.ts';
import { writesNothing } from './writes-nothing.ts';

export type CaseResult = { id: string } & (
  | { status: 'recorded'; local: Outcome; shown: Shown }
  | { status: 'same' }
  | { status: 'differs'; diff: string[] }
  | { status: 'failed'; message: string }
  | { status: 'other-org'; message: string }
);

export type RecordingEvent =
  | { event: 'orgs'; orgs: string[]; leftOut: string[] }
  | { event: 'waiting'; holder?: LockHolder }
  | { event: 'turn'; org: string }
  | { event: 'note'; line: string }
  | { event: 'result'; result: CaseResult }
  | { event: 'done'; orgs: string[]; results: CaseResult[] };

export interface RecordingRequest {
  cases: Case[];
  compare: boolean;
  targetOrg?: string;
  pool?: string[];
  open?: (alias: string) => Promise<ScratchOrg>;
  lock?: LockOptions;
}

type Report = (event: RecordingEvent) => void;

export function sampleCases(cases: Case[], perArea = 8): Case[] {
  const areas = new Map<string, Case[]>();
  for (const c of cases) {
    if (c.variant !== DEFAULT_VARIANT || c.switched.length) continue;
    areas.set(dirname(c.id), [...(areas.get(dirname(c.id)) ?? []), c]);
  }
  return [...areas.values()].flatMap((area) => {
    const step = Math.max(1, Math.floor(area.length / perArea));
    return area.filter((_, i) => i % step === 0).slice(0, perArea);
  });
}

export function casesToRecord(filters: string[], compare: boolean, dir = CASES_DIR): Case[] {
  if (compare && !filters.length) return sampleCases(listCases(undefined, dir));
  return casesMatching(filters, dir);
}

const WORTH_AN_ORG = 10;

function worthOf(c: Case): number {
  if (c.kind === 'test') return 4;
  const shared = c.kind === 'compile' || (c.kind === 'script' && writesNothing(c, readFileSync(c.path, 'utf8')));
  return shared ? 0.1 : 1;
}

const orgsWorth = (cases: Case[]): number => Math.ceil(cases.reduce((sum, c) => sum + worthOf(c), 0) / WORTH_AN_ORG);

function sharesOf(cases: Case[], orgs: ScratchOrg[], tried: ReadonlyMap<string, ReadonlySet<string>> = new Map()): Case[][] {
  const shares = orgs.map((): Case[] => []);
  const together = (c: Case) => c.kind === 'compile' || c.switched.length > 0;
  cases.forEach((c, i) => {
    const from = together(c) ? 0 : i;
    const at = orgs.map((_, k) => (from + k) % orgs.length).find((k) => !tried.get(c.id)?.has(orgs[k]!.orgId));
    if (at !== undefined) shares[at]!.push(c);
  });
  return shares;
}

export async function recordingRun({ cases, compare, targetOrg, pool = poolAliases(), open = openScratchOrg, lock }: RecordingRequest, report: Report): Promise<{ results: CaseResult[]; unrecorded: string[] }> {
  const leftOut: string[] = [];
  const orgs = targetOrg ? [await open(targetOrg)] : await openPool(pool, open, (line) => leftOut.push(line));
  report({ event: 'orgs', orgs: orgs.map((o) => o.targetOrg), leftOut });
  const results = new Map<string, CaseResult>();
  const tried = new Map(cases.map((c) => [c.id, new Set<string>()]));
  const used = new Set<string>();
  let remaining = cases;
  for (;;) {
    const open = orgs.filter((o) => remaining.some((c) => !tried.get(c.id)!.has(o.orgId)));
    if (!open.length) break;
    await inPoolTurns(
      open,
      orgsWorth(remaining),
      async (taken) => {
        const shares = sharesOf(remaining, taken, tried);
        const runs = await Promise.allSettled(
          taken.map(async (org, i) => {
            const share = shares[i]!;
            if (!share.length) return;
            used.add(org.targetOrg);
            report({ event: 'turn', org: org.targetOrg });
            for (const c of share) tried.get(c.id)!.add(org.orgId);
            for (const result of await recordInOrg(share, org, compare, report)) results.set(result.id, result);
          }),
        );
        const failed = runs.find((run) => run.status === 'rejected');
        if (failed) throw failed.reason;
      },
      { ...lock, onWait: (holder) => report({ event: 'waiting', holder }) },
    );
    remaining = remaining.filter((c) => !results.has(c.id) || results.get(c.id)!.status === 'other-org');
  }
  const inOrder = cases.flatMap((c) => results.get(c.id) ?? []);
  report({ event: 'done', orgs: [...used], results: inOrder });
  return { results: inOrder, unrecorded: remaining.map((c) => c.id) };
}

async function recordInOrg(cases: Case[], org: ScratchOrg, compare: boolean, report: Report): Promise<CaseResult[]> {
  const suites = suiteClasses(org, (line) => report({ event: 'note', line }));
  const user = recordingUser(org);
  const meetsRecords = cases.some((c) => c.kind === 'script' && /\bSELECT\b/i.test(readFileSync(c.path, 'utf8')));
  const [terms] = await Promise.all([referenceTerms(org), suites.deployShared(cases), ...(meetsRecords ? [cleanOrg(org, 'before the run')] : [])]);
  const sessionFor = uiSessions(org);
  let prepared = '';
  let switched: Case | undefined;
  const unswitch = async () => {
    if (switched) await unswitchOrg(switched, org.targetOrg, orgIoOf(org));
    switched = undefined;
  };
  const fit = async (c: Case) => {
    const needed = JSON.stringify([c.variant, c.switched]);
    if (needed !== prepared) {
      await unswitch();
      prepared = '';
      switched = c;
      await prepareOrg(c, org.targetOrg, orgIoOf(org));
      prepared = needed;
    }
    await suites.fit(c);
    await user.fit(c);
  };
  const together = new Map<string, unknown>();
  const recordTogether = async () => {
    const plain = cases.filter((c) => c.variant === DEFAULT_VARIANT && !c.switched.length && !hasShadows(c) && (c.user ?? restingUser()) === restingUser());
    for (const kind of new Set(plain.map(kindOf))) {
      const members = plain.filter((c) => kindOf(c) === kind);
      if (!kind.recordTogether || members.length < 2) continue;
      try {
        if (members[0]!.kind !== 'compile') await fit(members[0]!);
        for (const [id, recording] of await kind.recordTogether(members, org)) together.set(id, recording);
      } catch (err) {
        report({ event: 'note', line: `recorded one at a time, since recording them together failed: ${(err as Error).message}` });
      }
    }
  };
  const resultOf = async (c: Case): Promise<CaseResult> => {
    const kind = kindOf(c);
    const { id } = c;
    const made = async () => {
      const recording = together.get(id) ?? (await kind.record(c, org, sessionFor));
      if (recording instanceof Error) throw recording;
      return c.variant === DEFAULT_VARIANT ? terms.inReference(recording) : recording;
    };
    if (compare) {
      const recorded = kind.recorded(c);
      const diff = recorded === undefined ? ['no recording'] : kind.differences(c, recorded, await made());
      return diff.length ? { id, status: 'differs', diff } : { id, status: 'same' };
    }
    if (c.variant === DEFAULT_VARIANT && kind.assertsInOrg && terms.assertsPrefix(readFileSync(c.path, 'utf8'))) {
      throw new OtherOrgError(`${id} asserts a key prefix this org gave to something else: record it in the reference org`);
    }
    const recording = await made();
    refuseOverEmailLimit(c, recording);
    kind.write(c, recording);
    return { id, status: 'recorded', local: checkCase(c), shown: kind.shown(recording) };
  };

  const results: CaseResult[] = [];
  try {
    await recordTogether();
    for (const c of cases) {
      let result: CaseResult;
      try {
        if (!together.has(c.id)) await fit(c);
        result = await resultOf(c);
      } catch (err) {
        result = { id: c.id, status: err instanceof OtherOrgError ? 'other-org' : 'failed', message: (err as Error).message };
      }
      results.push(result);
      report({ event: 'result', result });
    }
  } finally {
    await user.rest().finally(suites.rest).finally(unswitch);
  }
  return results;
}
