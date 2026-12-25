// The kinds of conformance case, listed once: finding the cases, stubbing a new one, and checking one against its recording.

import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { slashed } from '@napex/schema';
import { setClock } from '@napex/apex-model';
import { CASES_DIR, type Case, type CaseKind, type Outcome } from './case.ts';
import { compileKind } from './compile-case.ts';
import { areaDirs, nextNumber } from './numbering.ts';
import { scriptKind } from './script-case.ts';
import { testKind } from './test-case.ts';
import { uiapiKind } from './uiapi/uiapi-kind.ts';

const KINDS: Record<Case['kind'], CaseKind> = {
  uiapi: uiapiKind,
  compile: compileKind,
  script: scriptKind,
  test: testKind,
};

const NAMES = Object.keys(KINDS) as Case['kind'][];

export const kindOf = (c: Case): CaseKind => KINDS[c.kind];

export function listCases(filter?: string, dir = CASES_DIR): Case[] {
  const out: Case[] = [];
  const walk = (folder: string) => {
    for (const name of readdirSync(folder).sort()) {
      const path = join(folder, name);
      if (statSync(path).isDirectory()) walk(path);
      else {
        const kind = NAMES.find((k) => KINDS[k].claims(name, folder));
        const id = slashed(relative(dir, path));
        if (kind && (!filter || id.includes(filter))) out.push({ kind, id, path, ...KINDS[kind].read(path) });
      }
    }
  };
  walk(dir);
  return out;
}

export function casesMatching(filters: string[], dir = CASES_DIR): Case[] {
  if (!filters.length) return listCases(undefined, dir);
  const matched = filters.map((filter) => ({ filter, cases: listCases(filter, dir) }));
  const none = matched.filter((m) => !m.cases.length).map((m) => m.filter);
  if (none.length) throw new Error(`no case matches ${none.join(', ')}`);
  return [...new Map(matched.flatMap((m) => m.cases).map((c) => [c.id, c])).values()];
}

export function newCase(casesDir: string, area: string, slug: string): string {
  if (!/^[a-z][a-z0-9-]*$/.test(slug)) throw new Error(`the case name must be lower-case words joined by dashes, not "${slug}"`);
  if (!existsSync(join(casesDir, area))) throw new Error(`no area "${area}" under ${casesDir}: ${areaDirs(casesDir).join(', ')}`);
  const kind = Object.values(KINDS).find((k) => k.areas.includes(area)) ?? KINDS.script;
  const { name, text } = kind.stub(slug, { area, number: nextNumber(casesDir, area) });
  writeFileSync(join(casesDir, area, name), text, { flag: 'wx' });
  return `${area}/${name}`;
}

const RUNS_AT = Date.UTC(2026, 11, 22, 9);

export function checkCase(c: Case): Outcome {
  const start = performance.now();
  const restoreClock = setClock(RUNS_AT);
  const base = () => ({ id: c.id, ms: performance.now() - start });
  try {
    const kind = kindOf(c);
    const local = kind.run(c);
    const outcome = { ...base(), shown: local.shown };
    const recorded = kind.recorded(c);
    if (recorded === undefined) return { ...outcome, status: 'unrecorded' };
    if ('gap' in local) return { ...outcome, status: 'not-implemented', feature: local.gap };
    const diff = 'problem' in local ? [local.problem] : kind.differences(c, recorded, local.made);
    return diff.length ? { ...outcome, status: 'fail', diff } : { ...outcome, status: 'pass' };
  } catch (err) {
    const message = `crashed: ${err instanceof Error ? err.message : String(err)}`;
    return { ...base(), shown: { debug: [] }, status: 'fail', diff: [message] };
  } finally {
    restoreClock();
  }
}
