// A recording run: the cases recorded or compared one at a time in a scratch org, fitted to each, and what happened reported as data.

import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CASES_DIR, type Case, type Outcome, type Shown } from '../case.ts';
import { casesMatching, checkCase, kindOf, listCases } from '../kinds.ts';
import type { LockHolder, LockOptions } from '@napex/project';
import { orgIoOf } from '../scratch-orgs/deploy.ts';
import { inPoolTurn, openPool, OtherOrgError, poolAliases, refuseOverEmailLimit } from '../scratch-orgs/pool.ts';
import { openScratchOrg, type ScratchOrg } from '../scratch-orgs/scratch-org.ts';
import { DEFAULT_VARIANT, prepareOrg, unswitchOrg } from '../scratch-orgs/variants.ts';
import { suiteClasses } from '../suite-classes.ts';
import { uiSessions } from '../uiapi/uiapi-user.ts';
import { recordingUser } from './recording-user.ts';
import { referenceTerms } from './reference-org.ts';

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
  | { event: 'case'; id: string; index: number; total: number }
  | { event: 'result'; result: CaseResult }
  | { event: 'done'; org: string; results: CaseResult[] };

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

export async function recordingRun({ cases, compare, targetOrg, pool = poolAliases(), open = openScratchOrg, lock }: RecordingRequest, report: Report): Promise<{ results: CaseResult[]; unrecorded: string[] }> {
  const leftOut: string[] = [];
  let orgs = targetOrg ? [await open(targetOrg)] : await openPool(pool, open, (line) => leftOut.push(line));
  report({ event: 'orgs', orgs: orgs.map((o) => o.targetOrg), leftOut });
  const results = new Map<string, CaseResult>();
  let remaining = cases;
  while (remaining.length && orgs.length) {
    let used!: ScratchOrg;
    remaining = await inPoolTurn(
      orgs,
      async (org) => {
        used = org;
        report({ event: 'turn', org: org.targetOrg });
        const made = await recordInOrg(remaining, org, compare, report);
        for (const result of made) results.set(result.id, result);
        report({ event: 'done', org: org.targetOrg, results: made });
        return remaining.filter((c) => results.get(c.id)?.status === 'other-org');
      },
      { ...lock, onWait: (holder) => report({ event: 'waiting', holder }) },
    );
    orgs = orgs.filter((o) => o !== used);
  }
  return { results: [...results.values()], unrecorded: remaining.map((c) => c.id) };
}

async function recordInOrg(cases: Case[], org: ScratchOrg, compare: boolean, report: Report): Promise<CaseResult[]> {
  const suites = suiteClasses(org, (line) => report({ event: 'note', line }));
  await suites.deployShared(cases);
  const user = recordingUser(org);
  const terms = await referenceTerms(org);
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
    const plain = cases.filter((c) => c.variant === DEFAULT_VARIANT && !c.switched.length);
    for (const kind of new Set(plain.map(kindOf))) {
      const members = plain.filter((c) => kindOf(c) === kind);
      if (!kind.recordTogether || members.length < 2) continue;
      try {
        for (const [id, recording] of await kind.recordTogether(members, org)) together.set(id, recording);
      } catch (err) {
        report({ event: 'note', line: `recorded one at a time, since the shared deploy failed: ${(err as Error).message}` });
      }
    }
  };
  const resultOf = async (c: Case): Promise<CaseResult> => {
    const kind = kindOf(c);
    const { id } = c;
    const made = async () => {
      const recording = together.get(id) ?? (await kind.record(c, org, sessionFor));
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
    for (const [index, c] of cases.entries()) {
      report({ event: 'case', id: c.id, index, total: cases.length });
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
