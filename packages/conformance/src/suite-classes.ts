// The classes a run's cases need in the org: those the cases name and every trigger of their suites before the run, and those that shadow platform names only while their own cases record.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { deployClasses, deploySources, removeClasses, sourcesIn, type ApexSource } from './scratch-orgs/deploy.ts';
import type { Case } from './case.ts';
import { kindOf } from './kinds.ts';
import type { ScratchOrg } from './scratch-orgs/scratch-org.ts';

const shadows = (dir: string): boolean => existsSync(join(dir, 'shadows-platform'));

export const hasShadows = (c: Case): boolean => !!c.classesDir && shadows(c.classesDir);

const wordsOf = (text: string): string[] => text.toLowerCase().match(/\w+/g) ?? [];

const LISTS_CLASSES = /\bApex(?:Class|Trigger)\b/i;

export function neededBy(texts: string[], sources: ApexSource[]): ApexSource[] {
  if (texts.some((t) => LISTS_CLASSES.test(t))) return sources;
  const classes = new Map(sources.filter((s) => s.type === 'ApexClass').map((s) => [s.name.toLowerCase(), s]));
  const needed = new Set(sources.filter((s) => s.type === 'ApexTrigger'));
  const reach = (text: string) => {
    for (const word of wordsOf(text)) {
      const named = classes.get(word);
      if (named) needed.add(named);
    }
  };
  texts.forEach(reach);
  for (const source of needed) reach(source.body);
  return [...needed];
}

export function suiteClasses(org: ScratchOrg, log: (line: string) => void) {
  let held: string | undefined;
  const rest = async () => {
    if (!held) return;
    await removeClasses(held, org);
    log(`removed ${held}`);
    held = undefined;
  };
  return {
    async deployShared(cases: Case[]): Promise<void> {
      const dirs = [...new Set(cases.flatMap((c) => kindOf(c).classDirs(c)))].filter((dir) => !shadows(dir));
      if (!dirs.length) return;
      const suite = [...new Map(dirs.flatMap((dir) => sourcesIn(dir, org)).map((s) => [`${s.type} ${s.name}`, s])).values()];
      const needed = neededBy(cases.filter((c) => kindOf(c).classDirs(c).length).map((c) => readFileSync(c.path, 'utf8')), suite);
      const deployed = await deploySources(org, needed, suite).catch((err: Error) => {
        throw new Error(`deploy of the cases' classes failed: ${err.message}`);
      });
      if (deployed.length) log(`deployed ${deployed.length > 5 ? `${deployed.length} classes` : deployed.join(', ')} to ${org.targetOrg}`);
    },
    async fit(c: Case): Promise<void> {
      const needed = c.classesDir && shadows(c.classesDir) ? c.classesDir : undefined;
      if (needed === held) return;
      await rest();
      if (!needed) return;
      held = needed;
      log(`${(await deployClasses(needed, org)) === 'deployed' ? 'deployed' : 'already in the org:'} ${needed}`);
    },
    rest,
  };
}
