import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkCase, inPoolTurn, listCases, maskIds, openPool, recordCompileCase, recordingRun, type Recording } from '@napex/conformance';

const METHODS_A_CLASS = 200;
const LONGEST_SCRIPT = 15_000;
const HEADER = '// runtime hunt\n';
const MARK = 'question ';

export interface Question {
  key: string;
  code: string;
  rollback?: true;
}

type Kind = 'agree' | 'gap' | 'otherAnswer' | 'orgRefusesToCompile' | 'unanswered';

interface Answer {
  key: string;
  code: string;
  kind: Kind;
  org: string[] | null;
  napex: string[];
}

interface Asked {
  answers: Record<string, string[]>;
  refused: Record<string, string>;
}

function lineOf({ key, code, rollback }: Question): string {
  if (/[\n']/.test(key) || code.includes('\n')) throw new Error(`a question takes one line, and its key no quote: ${key}`);
  const [before, after] = rollback ? ['Savepoint huntStart = Database.setSavepoint(); ', ' Database.rollback(huntStart);'] : ['', ''];
  return `if (true) { System.debug('${MARK}${key}'); ${before}try { ${code} } catch (Exception huntError) { System.debug(huntError.getTypeName() + ': ' + huntError.getMessage()); }${after} }`;
}

export const scriptOf = (questions: Question[], header = HEADER): string => `${header}${questions.map(lineOf).join('\n')}\n`;

function scriptsOf(questions: Question[], most: number): Question[][] {
  const scripts: Question[][] = [];
  let length = Infinity;
  for (const q of questions) {
    const size = lineOf(q).length + 1;
    if (length + size > LONGEST_SCRIPT || scripts.at(-1)!.length >= most) {
      scripts.push([]);
      length = 0;
    }
    scripts.at(-1)!.push(q);
    length += size;
  }
  return scripts;
}

function answersIn(debug: Recording['debug']): Map<string, string[]> {
  const answers = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const { message } of debug) {
    if (message.startsWith(MARK)) answers.set(message.slice(MARK.length), (current = []));
    else current?.push(message);
  }
  return answers;
}

const fresh = (folder: string): string => {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  return folder;
};

async function refusedByTheCompiler(folder: string, questions: Question[]): Promise<Record<string, string>> {
  const dir = fresh(join(folder, 'compile-check'));
  const units: string[] = [];
  for (let from = 0; from < questions.length; from += METHODS_A_CLASS) {
    const methods = questions.slice(from, from + METHODS_A_CLASS).map((q, i) => `void m${i}() { ${lineOf(q)} }`);
    units.push(`public class Sb_Hunt${units.length} {\n${methods.join('\n')}\n}`);
  }
  mkdirSync(join(dir, 'compile'));
  writeFileSync(join(dir, 'compile', '001-hunt.compile.cls'), units.join('\n// next class\n'));
  const [check] = listCases(undefined, dir);
  const { classes } = await inPoolTurn(await openPool(), (org) => recordCompileCase(check!, org));
  const refused: Record<string, string> = {};
  for (const [at, { problem, others = [] }] of classes.entries())
    for (const p of problem ? [problem, ...others] : []) {
      const q = questions[at * METHODS_A_CLASS + (p.line ?? 0) - 2];
      if (!q) throw new Error(`the org refuses a class for a reason outside its questions: ${p.message}`);
      refused[q.key] ??= p.message;
    }
  return refused;
}

async function askTheOrg(folder: string, questions: Question[], most: number): Promise<Asked> {
  const refused = await refusedByTheCompiler(folder, questions);
  const answers: Asked['answers'] = {};
  let pending = questions.filter((q) => !(q.key in refused));
  while (pending.length) {
    const dir = fresh(join(folder, 'asked'));
    const scripts = scriptsOf(pending, most);
    scripts.forEach((script, i) => writeFileSync(join(dir, `${String(i).padStart(5, '0')}-hunt.apex`), scriptOf(script)));
    const cases = listCases(undefined, dir);
    const { results } = await recordingRun({ cases, compare: false }, (e) => {
      if (e.event === 'turn') console.log(`${scripts.length} scripts, ${pending.length} questions, in ${e.org}`);
    });
    const failed = results.flatMap((r) => (r.status === 'failed' ? [r.message] : []));
    if (failed.length) console.log(`${failed.length} scripts failed: ${failed[0]}`);
    const before = pending.length;
    for (const [i, script] of scripts.entries()) {
      const path = cases[i]!.expectedPath;
      if (!existsSync(path)) continue;
      const recording = JSON.parse(readFileSync(path, 'utf8')) as Recording;
      if (!recording.compiled) {
        const line = /line (\d+)/i.exec(recording.compileProblem ?? '')?.[1];
        const culprit = script[line ? Number(line) - 2 : 0];
        if (script.length === 1 || (line && culprit)) refused[culprit!.key] = recording.compileProblem!;
        continue;
      }
      const given = answersIn(recording.debug);
      for (const [key, lines] of given) answers[key] = lines;
      const last = [...given.keys()].at(-1);
      if (recording.exception && last) answers[last]!.push(`uncaught ${recording.exception.type}: ${recording.exception.message}`);
    }
    pending = pending.filter((q) => !(q.key in answers) && !(q.key in refused));
    if (pending.length === before) break;
  }
  return { answers, refused };
}

const masked = (lines: string[]): string[] => maskIds({ debug: lines.map((message) => ({ line: 1, level: 'DEBUG', message })), exception: null }).debug.map((d) => d.message);

function askNapex(folder: string, questions: Question[]): Map<string, { lines: string[]; gap: boolean }> {
  const dir = fresh(join(folder, 'here'));
  const path = join(dir, '001-hunt.apex');
  writeFileSync(path, HEADER);
  const [here] = listCases(undefined, dir);
  return new Map(
    questions.map((q) => {
      writeFileSync(path, scriptOf([q]));
      const outcome = checkCase(here!);
      const { debug, end } = outcome.shown as { debug: Recording['debug']; end?: Recording & { notImplemented: string | null } };
      const lines = answersIn(debug).get(q.key) ?? [];
      if (outcome.status === 'fail') lines.push(...outcome.diff);
      if (end?.notImplemented) lines.push(end.notImplemented);
      else if (end && !end.compiled) lines.push(`does not compile: ${end.compileProblem}`);
      else if (end?.exception) lines.push(`uncaught ${end.exception.type}: ${end.exception.message}`);
      return [q.key, { lines, gap: !!end?.notImplemented }];
    }),
  );
}

export async function hunt(folder: string, questions: Question[], { stored = false, most = 100 } = {}): Promise<Answer[]> {
  if (new Set(questions.map((q) => q.key)).size < questions.length) throw new Error('two questions have the same key');
  mkdirSync(folder, { recursive: true });
  const file = join(folder, 'answers.json');
  if (!stored) writeFileSync(file, JSON.stringify(await askTheOrg(folder, questions, most)));
  const { answers, refused } = JSON.parse(readFileSync(file, 'utf8')) as Asked;
  const napex = askNapex(folder, questions);
  const result = questions.map(({ key, code }): Answer => {
    const { lines, gap } = napex.get(key)!;
    const org = answers[key] ?? null;
    const same = org && JSON.stringify(masked(org)) === JSON.stringify(masked(lines));
    const kind = key in refused ? 'orgRefusesToCompile' : !org ? 'unanswered' : same ? 'agree' : gap ? 'gap' : 'otherAnswer';
    return { key, code, kind, org: org ?? (key in refused ? [refused[key]!] : null), napex: lines };
  });
  writeFileSync(join(folder, 'differences.json'), JSON.stringify(result.filter((a) => a.kind !== 'agree'), null, 1));
  const counts: Partial<Record<Kind, number>> = {};
  for (const { kind } of result) counts[kind] = (counts[kind] ?? 0) + 1;
  console.log(JSON.stringify({ asked: result.length, ...counts }));
  return result;
}
