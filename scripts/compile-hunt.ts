import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compileProblems, compileUnits, recordCompileCase } from '../packages/conformance/src/compile-case.ts';
import { listCases } from '../packages/conformance/src/kinds.ts';
import type { CompileRecording } from '../packages/conformance/src/recordings.ts';
import { differenceGroups, shownGroups } from '../packages/conformance/src/hunt/groups.ts';
import { inPoolTurn, openPool } from '../packages/conformance/src/scratch-orgs/pool.ts';

const PROBES_A_CLASS = 200;
const ALSO = ' and ';
const BETWEEN = '\n// next class\n';

type Kind = 'agree' | 'napexMisses' | 'napexRefusesWrongly' | 'otherText';

export interface Probe {
  line: string;
  org?: string;
  napex?: string;
  kind: Kind;
}

export interface Group {
  stem: string;
  probes: string[];
}

const methodOf = (probe: string, i: number): string => {
  const at = probe.indexOf('(');
  return `${probe.slice(0, at) || 'void'} m${i}${probe.slice(at)}`;
};

export function classesOf(prefix: string, groups: Group[]): string {
  let n = 0;
  const units: string[] = [];
  for (const { stem, probes } of groups)
    for (let from = 0; from < probes.length; from += PROBES_A_CLASS) {
      const name = `${`${prefix}_${stem.replace(/\W+/g, '_')}`.slice(0, 30).replace(/__+/g, '_').replace(/_$/, '')}_${n++}C`;
      units.push(`public class ${name} {\n${probes.slice(from, from + PROBES_A_CLASS).map((p, i) => `  ${methodOf(p, i)}`).join('\n')}\n}`);
    }
  return units.join(BETWEEN);
}

function messages(classes: CompileRecording['classes']): Map<string, Map<number | null, string>> {
  return new Map(
    classes.map((c) => {
      const lines = new Map<number | null, string>();
      for (const p of [...(c.problem ? [c.problem] : []), ...(c.others ?? [])]) lines.set(p.line, [...(lines.get(p.line)?.split(ALSO) ?? []), p.message].sort().join(ALSO));
      return [c.name, lines];
    }),
  );
}

const kindOf = (org?: string, napex?: string): Kind => (org === napex ? 'agree' : !napex ? 'napexMisses' : !org ? 'napexRefusesWrongly' : 'otherText');

async function asked(folder: string, slug: string, source: () => string, stored: boolean) {
  mkdirSync(join(folder, 'compile'), { recursive: true });
  const stub = join(folder, 'compile', `001-${slug}.compile.cls`);
  if (!stored) writeFileSync(stub, source());
  const [hunt] = listCases(undefined, folder);
  if (!stored) writeFileSync(hunt!.expectedPath, JSON.stringify(await inPoolTurn(await openPool(), (org) => recordCompileCase(hunt!, org))));
  const org = messages((JSON.parse(readFileSync(hunt!.expectedPath, 'utf8')) as CompileRecording).classes);
  return { org, napex: messages(compileProblems(hunt!)), units: compileUnits(readFileSync(stub, 'utf8')) };
}

export async function answersTo(folder: string, slug: string, source: () => string, stored = false): Promise<Probe[]> {
  const { org, napex, units } = await asked(folder, slug, source, stored);
  return units.flatMap((unit) =>
    unit.body.split('\n').flatMap((text, i): Probe[] => {
      const [, returns, rest] = /^ {2}(\S+) m\d+(\(.*)$/.exec(text) ?? [];
      if (!rest) return [];
      const line = `${returns === 'void' ? '' : returns}${rest}`;
      const [o, n] = [org.get(unit.name)?.get(i + 1), napex.get(unit.name)?.get(i + 1)];
      return [{ line, org: o, napex: n, kind: kindOf(o, n) }];
    }),
  );
}

export const sourceOf = (classes: readonly string[]): string => classes.join(BETWEEN);

export async function classAnswersTo(folder: string, slug: string, source: () => string, stored = false): Promise<Probe[]> {
  const { org, napex, units } = await asked(folder, slug, source, stored);
  const all = (lines?: Map<number | null, string>) => [...(lines ?? [])].sort(([a], [b]) => (a ?? 0) - (b ?? 0)).map(([line, message]) => `${line}: ${message}`).join(ALSO) || undefined;
  return units.map(({ name, body }) => {
    const [o, n] = [all(org.get(name)), all(napex.get(name))];
    return { line: body.trimEnd(), org: o, napex: n, kind: kindOf(o, n) };
  });
}

export function report(folder: string, probes: readonly Probe[]): void {
  const count = (kind: Kind) => probes.filter((p) => p.kind === kind).length;
  console.log(`${probes.length} probes: ${count('agree')} agree, ${count('napexMisses')} only the org refuses, ${count('napexRefusesWrongly')} only Napex refuses, ${count('otherText')} with another text`);
  writeFileSync(join(folder, 'differences.json'), JSON.stringify(probes.filter((p) => p.kind !== 'agree'), null, 1));
  console.log(shownGroups(differenceGroups(probes.map((p) => ({ ...p, text: p.line })))).join('\n'));
}

export function thinned<P extends Probe>(probes: readonly P[], what: (probe: P) => string, most = (answer: string) => (answer === 'compiles' ? 1 : 2)): string[] {
  const seen = new Map<string, number>();
  return probes.flatMap((p) => {
    const answer = p.org?.split(':')[0] ?? 'compiles';
    const key = `${what(p)} ${answer}`;
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return n <= most(answer) ? [p.line] : [];
  });
}
