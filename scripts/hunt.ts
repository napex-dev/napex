import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { ApexSyntaxError } from '../packages/apex/interpreter/src/index.ts';
import { CASES_DIR, type Case } from '../packages/conformance/src/case.ts';
import { compileProblems } from '../packages/conformance/src/compile-case.ts';
import { groupedBy } from '../packages/conformance/src/hunt/by.ts';
import { helpersOf, probesOf, type Grid, type Lists, type Probe } from '../packages/conformance/src/hunt/grid.ts';
import { differenceGroups, ruleOf, patternOf, shownGroups, type Compared, type Kind } from '../packages/conformance/src/hunt/groups.ts';
import { methodsClass, settle, wholeClass, type Answer, type Unit } from '../packages/conformance/src/hunt/settle.ts';
import { listCases } from '../packages/conformance/src/kinds.ts';
import { nextNumber } from '../packages/conformance/src/numbering.ts';
import type { CompileProblem } from '../packages/conformance/src/recordings.ts';
import { compileProblemsIn } from '../packages/conformance/src/scratch-orgs/deploy.ts';
import { inPoolTurn, openPool } from '../packages/conformance/src/scratch-orgs/pool.ts';
import { rootOf, suitesFolder } from './repo-root.mjs';

const USAGE = `npm run hunt -- <command>
  ask <topic>                 asks a scratch org every question of scripts/hunts/<topic>.json it has not answered yet
  score <topic> [--second]    where Napex differs, in groups; --second opens the held-out set
  score <topic> --text        only the refusals in another text, by the values of the slots they share
  rule <topic> [template]     what the org answers, as a rule for each template (first set until the second is open)
  accepts <topic> [template]  only what the org accepts, as one table for each template
  show <topic> <group>        the questions of one group of the score
  left <topic>                every difference, one on a line: the question, the org, Napex
  keep <topic>                writes a thin compile case of the questions that agree
  projects                    what napex check newly refuses in the public suites, against the base on origin/main
  check                       typecheck, checker tests, compile cases, every stored hunt and the projects, in one short report`;

const CLASSES_A_DEPLOY = 4000;
const AT_ONCE = 3;
const SHOWN = 10;
const CRASH = 'An unexpected error occurred';

const root = rootOf([]);
const cache = process.env.NAPEX_CACHE_DIR ?? join(homedir(), '.cache', 'napex');
const store = join(cache, 'hunts');
const json = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

function refuse(message: string): never {
  console.error(`hunt: ${message}`);
  process.exit(2);
}

const asHelper = (body: string): Unit => ({ name: /\b(?:class|interface|enum)\s+(\w+)/.exec(body)![1]!, body: `// helper\n${body}` });

function open(topic: string | undefined) {
  const path = join(root, 'scripts/hunts', `${topic}.json`);
  if (!topic || !existsSync(path)) refuse(`no scripts/hunts/${topic}.json\n${USAGE}`);
  const [grid, lists] = [json<Grid>(path), json<Lists>(join(root, 'scripts/hunts/lists.json'))];
  const helpers = helpersOf(grid, lists).map(asHelper);
  const needs = (text: string): Unit[] => {
    const found = new Set<Unit>();
    const texts = [text];
    for (const t of texts) for (const h of helpers) if (!found.has(h) && new RegExp(`\\b${h.name}\\b`, 'i').test(t)) (found.add(h), texts.push(h.body));
    return [...found];
  };
  const folder = join(store, topic);
  mkdirSync(folder, { recursive: true });
  const file = join(folder, 'answers.json');
  const answers: Record<string, Answer> = existsSync(file) ? json(file) : {};
  const keyOf = (text: string) => [...needs(text).map((h) => h.body).sort(), text].join('\n');
  return { topic, probes: probesOf(grid, lists), helpers, needs, folder, file, answers, keyOf };
}

type Hunt = ReturnType<typeof open>;

async function ask(hunt: Hunt) {
  const { probes, helpers, answers, file, keyOf } = hunt;
  const unasked = probes.filter((p) => !(keyOf(p.text) in answers));
  if (unasked.length) {
    const pool = await openPool(undefined, undefined, () => {});
    const problemsOf = async (part: Unit[]): Promise<Map<string, CompileProblem[]>> => {
      const problems = await inPoolTurn(pool, (org) => compileProblemsIn(org, [...helpers, ...part].map((u) => ({ ...u, apiVersion: null }))));
      if (![...problems.values()].flat().some((p) => p.message.startsWith(CRASH))) {
        for (const h of helpers) if (problems.has(h.name)) refuse(`the org refuses the helper ${h.name}: ${problems.get(h.name)![0]!.message}`);
        return problems;
      }
      if (part.length === 1) {
        console.log(`the org crashes on ${part[0]!.body.slice(0, 200)}`);
        return new Map([[part[0]!.name, [{ message: CRASH, line: null }]]]);
      }
      const half = Math.ceil(part.length / 2);
      return new Map([...(await problemsOf(part.slice(0, half))), ...(await problemsOf(part.slice(half)))]);
    };
    const judge = async (units: Unit[]) => {
      const found = new Map<string, CompileProblem[]>();
      const room = CLASSES_A_DEPLOY - helpers.length;
      for (let from = 0; from < units.length; from += room) for (const [name, p] of await problemsOf(units.slice(from, from + room))) found.set(name, p);
      console.log(`asked ${units.length} classes`);
      return found;
    };
    const got = await settle(unasked, judge);
    for (const [text, answer] of got) answers[keyOf(text)] = answer;
    writeFileSync(file, JSON.stringify(answers, null, 1));
  }
  console.log(`${unasked.length} new questions, ${probes.length} in all; ${probes.filter((p) => p.set === 'second').length} of them held out\n`);
  for (const [template, own] of groupedBy(probes.filter((p) => p.set === 'first'), (p) => p.template)) {
    const refused = own.filter((p) => answers[keyOf(p.text)]!.refused);
    const onlyOne = own.length > 1 && (refused.length === 0 || refused.length === own.length) ? '   <- always the same answer: is the template right?' : '';
    console.log(`${template}: ${own.length - refused.length} accepted, ${refused.length} refused${onlyOne}`);
    if (refused.length === own.length) console.log(`   ${refused[0]!.text}\n   ${answers[keyOf(refused[0]!.text)]!.refused}`);
  }
  console.log(`\nNext: npm run hunt -- rule ${hunt.topic}`);
}

const missing = ({ probes, answers, keyOf, topic }: Hunt) => {
  const n = probes.filter((p) => !(keyOf(p.text) in answers)).length;
  if (n) refuse(`the org has not answered ${n} questions of ${topic}: npm run hunt -- ask ${topic}`);
};

function napexJudge({ needs }: Hunt) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-hunt-'));
  process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'compile'), { recursive: true });
  const path = join(dir, 'compile', '001-hunt.compile.cls');
  writeFileSync(path, '');
  const [here] = listCases(undefined, dir) as [Case];
  const judge = (units: Unit[]) =>
    new Map(
      units.map(({ name, body }): [string, CompileProblem[]] => {
        writeFileSync(path, [...needs(body), { body }].map((u) => u.body).join('\n// next class\n'));
        try {
          const { problem, others = [] } = compileProblems(here).find((c) => c.name === name)!;
          return [name, problem ? [problem, ...others] : []];
        } catch (err) {
          if (err instanceof ApexSyntaxError) throw err;
          const message = `Gap: ${(err as Error).message}`;
          return [name, [{ message, line: null }]];
        }
      }),
    );
  return judge;
}

const kindOf = (org: string | null, napex: string | null): Kind => (org === napex ? 'agree' : napex?.startsWith('Gap: ') ? 'gap' : !napex ? 'napexMisses' : !org ? 'napexRefusesWrongly' : 'otherText');

async function compared(hunt: Hunt, second: boolean): Promise<(Compared & Probe)[]> {
  missing(hunt);
  const probes = hunt.probes.filter((p) => second || p.set === 'first');
  const here = await settle(probes, napexJudge(hunt));
  return probes.map((p) => {
    const [org, napex] = [hunt.answers[hunt.keyOf(p.text)]!.refused, here.get(p.text)!.refused];
    return { ...p, org, napex, kind: kindOf(org, napex) };
  });
}

const counts = (all: readonly Compared[]): string => {
  const n = (kind: Kind) => all.filter((p) => p.kind === kind).length;
  return `${n('agree')} of ${all.length} agree, ${n('napexRefusesWrongly')} only Napex refuses, ${n('napexMisses')} only the org refuses, ${n('otherText')} another text, ${n('gap')} Gaps`;
};

function textLines(all: (Compared & Probe)[]): string[] {
  const other = all.filter((p) => p.kind === 'otherText');
  const shared = [...groupedBy(other.flatMap((p) => Object.entries(p.slots).map(([slot, value]) => ({ p, at: `${slot} = ${value}` }))), (s) => s.at)];
  return shared
    .sort(([, a], [, b]) => b.length - a.length)
    .slice(0, 3 * SHOWN)
    .map(([at, own]) => `${own.length} × ${at}\n     ${own[0]!.p.text}\n     org:   ${own[0]!.p.org}\n     napex: ${own[0]!.p.napex}`);
}

const openedFile = ({ folder }: Hunt) => join(folder, 'second-when-opened.txt');

async function score(hunt: Hunt, openSecond: boolean): Promise<(Compared & Probe)[]> {
  const opened = openedFile(hunt);
  const all = await compared(hunt, openSecond || existsSync(opened));
  if (openSecond && !existsSync(opened)) writeFileSync(opened, counts(all.filter((p) => p.set === 'second')));
  return all;
}

function scoreLines(hunt: Hunt, all: (Compared & Probe)[]): string[] {
  const opened = openedFile(hunt);
  const lines = [`first set:  ${counts(all.filter((p) => p.set === 'first'))}`];
  if (!existsSync(opened)) return [...lines, 'second set: held out'];
  return [...lines, `second set: ${counts(all.filter((p) => p.set === 'second'))}`, `   when opened: ${readFileSync(opened, 'utf8')}`];
}

function rule({ topic, probes, answers, keyOf, folder }: Hunt, only: string | undefined) {
  const shown = probes.filter((p) => (p.set === 'first' || existsSync(join(folder, 'second-when-opened.txt'))) && (!only || p.template === only));
  if (!shown.length) refuse(`no template ${only} in ${topic}`);
  for (const [template, own] of groupedBy(shown, (p) => p.template)) {
    console.log(`${template}:  ${own[0]!.text.length > 200 ? '' : own[0]!.text}`);
    const cells = own.map((p) => {
      const { refused } = answers[keyOf(p.text)]!;
      return { slots: p.slots, answer: refused ? `refused: ${patternOf(refused, p.text, p.slots)}` : 'accepted' };
    });
    console.log(ruleOf(cells).join('\n'));
  }
}

function accepts({ topic, probes, answers, keyOf, folder }: Hunt, only: string | undefined) {
  const shown = probes.filter((p) => (p.set === 'first' || existsSync(join(folder, 'second-when-opened.txt'))) && (!only || p.template === only));
  if (!shown.length) refuse(`no template ${only} in ${topic}`);
  for (const [template, own] of groupedBy(shown, (p) => p.template)) {
    const values = (slot: string) => new Set(own.map((p) => p.slots[slot])).size;
    const [row, column] = Object.keys(own[0]!.slots).sort((a, b) => values(b) - values(a));
    const accepted = own.filter((p) => !answers[keyOf(p.text)]!.refused);
    const tables = [...groupedBy(accepted, (p) => Object.entries(p.slots).filter(([slot]) => slot !== row && slot !== column).map(([, value]) => value).join(' to '))].map(([rest, cells]) => ({
      rest,
      table: [...groupedBy(cells, (p) => p.slots[row!] ?? '')].map(([value, line]) => `  ${value} -> ${line.map((p) => p.slots[column!] ?? '').join(' | ')}`).join('\n'),
    }));
    console.log(`${template}:  ${own[0]!.text.length > 200 ? '' : own[0]!.text}`);
    for (const [table, same] of groupedBy(tables, (t) => t.table)) console.log(`${same.map((t) => t.rest).filter(Boolean).join(', ')}\n${table}`);
  }
}

async function keep(hunt: Hunt) {
  const { topic, helpers, needs, answers, keyOf } = hunt;
  const agreeing = (await compared(hunt, existsSync(openedFile(hunt)))).filter((p) => p.kind === 'agree');
  const seen = new Map<string, number>();
  const thin = agreeing.filter((p) => {
    const key = `${p.template} ${p.org ? patternOf(p.org, p.text, p.slots) : ''}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
    return seen.get(key)! <= 3;
  });
  const number = nextNumber(CASES_DIR, 'compile');
  const alone = thin.filter((p) => answers[keyOf(p.text)]!.alone);
  const together = thin.filter((p) => !alone.includes(p));
  const bodies = [
    ...(together.length ? [(name: string) => methodsClass(name, together.map((p) => p.text))] : []),
    ...alone.map((p) => (name: string) => (p.form === 'class' ? wholeClass(name, p.text) : methodsClass(name, [p.text]))),
  ].map((write, i) => write(`Sb_K${number}_${i}`));
  const used = new Set(bodies.flatMap(needs));
  const path = join(CASES_DIR, 'compile', `${number}-${topic}.compile.cls`);
  writeFileSync(path, `${[...helpers.filter((h) => used.has(h)).map((h) => h.body), ...bodies].join('\n// next class\n')}\n`);
  console.log(`${thin.length} questions in ${path}\nNext: npm run -s napex -- conformance record compile/${number} && npm run -s napex -- conformance check compile/${number}`);
}

interface Ran {
  status: number;
  out: string;
}

const run = (command: string, args: string[], cwd = root): Promise<Ran> =>
  new Promise((done, fail) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, NAPEX_NO_RC: '1' } });
    let out = '';
    child.stdout.on('data', (chunk) => (out += chunk));
    child.stderr.on('data', (chunk) => (out += chunk));
    child.on('error', fail);
    child.on('close', (status) => done({ status: status ?? 1, out }));
  });

async function several<T, R>(all: T[], most: number, work: (one: T) => Promise<R>): Promise<R[]> {
  const made: R[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: most }, async () => {
    while (next < all.length) {
      const i = next++;
      made[i] = await work(all[i]!);
    }
  }));
  return made;
}

interface Suite {
  sources?: string[];
  flags?: string[];
}

type Refusals = Record<string, string[]>;

async function refusalsIn(checkout: string): Promise<Refusals> {
  const { suites } = json<{ suites: Record<string, Suite> }>(join(root, 'scripts/suites.json'));
  const folder = suitesFolder([]);
  const names = Object.keys(suites).filter((name) => existsSync(join(folder, name)));
  if (!names.length) refuse(`no suites in ${folder}: npm run suites -- --fetch`);
  const found = await several(names, AT_ONCE, async (name): Promise<[string, string[]]> => {
    const { sources = [], flags = [] } = suites[name]!;
    const { status, out } = await run(join(checkout, 'bin/napex'), ['check', '--json', ...sources.flatMap((s) => ['--source', s]), ...flags], join(folder, name));
    const from = out.indexOf('{');
    if (status === 2 || from < 0) return [name, [`check stops: ${out.trim().split('\n')[0]}`]];
    const { problems } = JSON.parse(out.slice(from)) as { problems: { message: string; loc: { file: string; line: number } }[] };
    return [name, problems.map((p) => `${p.message}\t${relative(folder, p.loc.file)}:${p.loc.line}`)];
  });
  return Object.fromEntries(found);
}

async function baseRefusals(): Promise<{ sha: string; refusals: Refusals }> {
  const { status, out } = await run('git', ['merge-base', 'HEAD', 'origin/main']);
  if (status) refuse(out);
  const sha = out.trim().slice(0, 12);
  const file = join(store, 'base', `${sha}.json`);
  if (existsSync(file)) return { sha, refusals: json(file) };
  const checkout = join(store, 'base', sha);
  rmSync(checkout, { recursive: true, force: true });
  mkdirSync(checkout, { recursive: true });
  const made = await run('sh', ['-c', 'git archive "$1" | tar -x -C "$2" && cd "$2" && npm ci --ignore-scripts --prefer-offline', 'sh', sha, checkout]);
  if (made.status) refuse(`the base ${sha} could not be set up: ${made.out.slice(-500)}`);
  const refusals = await refusalsIn(checkout);
  writeFileSync(file, JSON.stringify(refusals));
  rmSync(checkout, { recursive: true, force: true });
  return { sha, refusals };
}

async function projects(): Promise<{ ok: boolean; lines: string[] }> {
  const { sha, refusals: base } = await baseRefusals();
  const now = await refusalsIn(root);
  const fresh = Object.entries(now).flatMap(([name, all]) => {
    const known = new Set(base[name]);
    return all.filter((r) => !known.has(r)).map((r) => ({ message: r.split('\t')[0]!, at: r.split('\t')[1] ?? '' }));
  });
  if (!fresh.length) return { ok: true, lines: [`${Object.keys(now).length} projects: nothing newly refused since ${sha}`] };
  const groups = [...groupedBy(fresh, (f) => f.message.replace(/: .*/s, '').replace(/ [A-Z][\w.<>]*/g, ' …')).values()].sort((a, b) => b.length - a.length);
  return { ok: false, lines: [`${fresh.length} NEW REFUSALS of code an org compiles, since ${sha}:`, ...groups.slice(0, SHOWN).map((g) => `  ${g.length} × ${g[0]!.message.slice(0, 200)}  e.g. ${g[0]!.at}`)] };
}

const lastLines = (out: string, n = 6): string[] => out.trim().split('\n').filter((l) => l.trim()).slice(-n).map((l) => `  ${l.slice(0, 220)}`);

async function check() {
  const passes = (name: string, args: string[]) => async () => {
    const { status, out } = await run('npm', ['run', '-s', ...args]);
    return { ok: !status, lines: status ? [`${name} FAILED`, ...lastLines(out, 12)] : [`${name}: passed`] };
  };
  const cases = async () => {
    const { out } = await run('npm', ['run', '-s', 'napex', '--', 'conformance', 'check', 'compile']);
    const [total, , fail, unbuilt] = /(\d+) pass · (\d+) fail · (\d+) not implemented/.exec(out) ?? [];
    const known = Number(/(\d+) of them known gaps/.exec(out)?.[1] ?? 0);
    const ok = !!total && Number(fail) + Number(unbuilt) <= known;
    return { ok, lines: ok ? [`compile cases: ${total}, all known gaps`] : ['compile cases FAILED: npm run -s napex -- conformance check compile', ...out.split('\n').filter((l) => l.includes('✗')).slice(0, SHOWN).map((l) => l.slice(0, 220)), ...lastLines(out, 2)] };
  };
  const stored = json<Record<string, { run: string[]; agree: number }>>(join(root, 'scripts/hunts/stored.json'));
  const older = Object.entries(stored).map(([name, { run: [script, ...args], agree }]) => async () => {
    const folder = join(store, name);
    if (!existsSync(folder)) return { ok: true, lines: [`${name}: no stored answers in ${folder}, not checked`] };
    const { status, out } = await run('node', ['--experimental-transform-types', '--stack-size=4000', join(root, 'scripts', script!), folder, ...args, '--stored']);
    const [line, now, wrong] = /^\d+ probes: (\d+) agree, .*?(\d+) only Napex refuses.*$/m.exec(out) ?? [];
    const ok = !status && Number(now) >= agree && wrong === '0';
    return { ok, asked: Number.parseInt(line ?? '0'), lines: ok ? [] : [`${name}: ${line ?? lastLines(out, 3).join('\n')}   <- was ${agree} agree, 0 only Napex refuses: ${join(folder, 'differences.json')}`] };
  });
  const own = readdirSync(join(root, 'scripts/hunts')).map((f) => f.replace(/\.json$/, '')).filter((t) => existsSync(join(store, t, 'answers.json')));
  const topics = own.map((topic) => async () => {
    const { status, out } = await run('npm', ['run', '-s', 'hunt', '--', 'score', topic, '--brief']);
    return { ok: !status, lines: [`${topic}: ${out.trim()}`] };
  });
  const work = [projects, cases, passes('checker tests', ['test', '--', 'packages/apex/type-checker']), passes('typecheck', ['typecheck']), ...topics, ...older];
  const results = await several(work, AT_ONCE, (w) => w());
  for (const { lines } of results) if (lines.length) console.log(lines.join('\n'));
  const kept = results.flatMap((r) => ('asked' in r && r.ok && r.asked ? [r.asked] : []));
  console.log(`older hunts: ${kept.length} stored sets agree as before (${kept.reduce((a, b) => a + b, 0)} answers)`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(failed ? `\n${failed} of ${results.length} checks failed` : `\nall ${results.length} checks passed`);
  process.exitCode = failed ? 1 : 0;
}

const argv = process.argv.slice(2);
const [command, topic, third] = argv.filter((a) => !a.startsWith('--'));
if (command === 'ask') await ask(open(topic));
else if (command === 'rule') {
  const hunt = open(topic);
  missing(hunt);
  rule(hunt, third);
} else if (command === 'accepts') {
  const hunt = open(topic);
  missing(hunt);
  accepts(hunt, third);
} else if (command === 'score') {
  const hunt = open(topic);
  const all = await score(hunt, argv.includes('--second'));
  console.log(scoreLines(hunt, all).join('\n'));
  if (argv.includes('--text')) console.log(`\n${textLines(all).join('\n')}`);
  else if (!argv.includes('--brief')) console.log(`\n${shownGroups(differenceGroups(all)).join('\n')}`);
  if (all.some((p) => p.kind === 'napexRefusesWrongly')) process.exitCode = 1;
} else if (command === 'show') {
  const group = differenceGroups(await score(open(topic), false))[Number(third) - 1];
  if (!group) refuse(`no group ${third}`);
  for (const p of group.probes.slice(0, SHOWN)) console.log(`${p.text}\n   org:   ${p.org ?? 'compiles'}\n   napex: ${p.napex ?? 'compiles'}`);
  if (group.probes.length > SHOWN) console.log(`… and ${group.probes.length - SHOWN} more`);
} else if (command === 'left') {
  for (const p of await score(open(topic), false)) if (p.kind !== 'agree') console.log([p.set, p.text, p.org ?? 'compiles', p.napex ?? 'compiles'].join('\t'));
} else if (command === 'keep') await keep(open(topic));
else if (command === 'projects') {
  const { ok, lines } = await projects();
  console.log(lines.join('\n'));
  process.exitCode = ok ? 0 : 1;
} else if (command === 'check') await check();
else refuse(USAGE);
