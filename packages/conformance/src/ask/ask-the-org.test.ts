import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { answersOf, ask, filled, keep, openScratchOrg, questionsIn, scriptOf, slotsIn, textOf, type AskedRun } from '@napex/conformance';
import type { OrgConnection } from '../scratch-orgs/connection.ts';

describe('questions', () => {
  it('are one a line, or blocks between --- lines', () => {
    expect(questionsIn("'a'.left(1)\n\n// a note\n1 + 1\n")).toEqual(["'a'.left(1)", '1 + 1']);
    expect(questionsIn('Integer i = 1;\nSystem.debug(i);\n---\n2')).toEqual(['Integer i = 1;\nSystem.debug(i);', '2']);
  });

  it('take every combination of the values of their slots', () => {
    const slots = slotsIn(["s='a' | null", 'n=0 | 1']);
    expect(filled(['$s.left($n)', '1'], slots)).toEqual(["'a'.left(0)", "'a'.left(1)", 'null.left(0)', 'null.left(1)', '1']);
    expect(() => filled(['$x'], slots)).toThrow('$x has no values');
  });
});

describe('answersOf', () => {
  const answered = (script: string, shown: (i: number) => string[] | undefined): AskedRun => {
    const marks = [...script.matchAll(/'(@napex-ask (\d+))'/g)];
    const debug: string[] = [];
    for (const [i, [, mark]] of marks.entries()) {
      debug.push(mark!);
      if (i === marks.length - 1) break;
      const lines = shown(i);
      if (!lines) return { debug, stopped: 'System.LimitException: stop' };
      debug.push(...lines);
    }
    return { debug };
  };

  const fakeRun = (ran: string[]) => async (script: string): Promise<AskedRun> => {
    ran.push(script);
    const lines = script.split('\n');
    const bad = lines.findIndex((l) => l.includes('bad'));
    if (bad >= 0) return { refused: { message: 'no such thing', line: bad + 1 }, debug: [] };
    return answered(script, (i) => (lines[i]!.includes('fatal') ? undefined : [/debug\((\w+)\); \}/.exec(lines[i]!)![1]!]));
  };

  it('asks many in one run', async () => {
    const ran: string[] = [];
    const questions = Array.from({ length: 50 }, (_, i) => `q${i}`);
    const answers = await answersOf(questions, fakeRun(ran));
    expect(questions.map((q) => textOf(answers.get(q)!))).toEqual(questions);
    expect(ran).toHaveLength(1);
  });

  it('gives each question its own answer when some do not compile or stop the run', async () => {
    const questions = ['a', 'bad1', 'b', 'fatal', 'c', 'bad2'];
    const answers = await answersOf(questions, fakeRun([]));
    expect(questions.map((q) => textOf(answers.get(q)!))).toEqual(['a', 'does not compile: no such thing', 'b', 'stops the transaction: System.LimitException: stop', 'c', 'does not compile: no such thing']);
  });

  it('believes a refusal only of a question asked alone', async () => {
    const blamesTheFirst = async (script: string): Promise<AskedRun> => (script.includes('open') ? { refused: { message: 'missing }', line: 1 }, debug: [] } : fakeRun([])(script));
    const answers = await answersOf(['a', 'b', 'open'], blamesTheFirst);
    expect([...answers].map(([q, a]) => `${q}: ${textOf(a)}`).sort()).toEqual(['a: a', 'b: b', 'open: does not compile: missing }']);
  });

  it('says that the setup is what does not compile', async () => {
    await expect(answersOf(['a'], async () => ({ refused: { message: 'no', line: 1 }, debug: [] }), 'bad setup;')).rejects.toThrow('the setup does not compile: no (line 1)');
  });

  it('rolls back what a question writes, and runs a question about limits alone', async () => {
    expect(scriptOf(['insert x;'])).toContain('Savepoint before0 = Database.setSavepoint(); try { insert x; }');
    const ran: string[] = [];
    await answersOf(['a', 'b', 'Limits'], fakeRun(ran));
    expect(ran).toHaveLength(2);
  });
});

describe('ask', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'napex-ask-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  function fakePool(logOf: Record<string, (script: string) => string>) {
    const ran: string[] = [];
    const open = (alias: string) => {
      const connection: OrgConnection = {
        targetOrg: alias,
        apiVersion: '68.0',
        rest: async (path) => {
          if (path.includes('Organization')) return { records: [{ Id: `00D${alias}`, IsSandbox: true, TrialExpirationDate: '2027-01-18' }] };
          return path.startsWith('/sobjects') ? { sobjects: [] } : { records: [] };
        },
        send: async () => ({ status: 200, body: null }),
        soap: async (_api, body) => {
          ran.push(alias);
          return `<debugLog>${logOf[alias]!(body)}</debugLog><result><compiled>true</compiled><success>true</success></result>`;
        },
      };
      return openScratchOrg(alias, async () => connection);
    };
    return { ran, request: { pool: Object.keys(logOf), open, lock: { dir } } };
  }

  const line = (message: string) => `10:00:00.0 (1)|USER_DEBUG|[1]|DEBUG|${message}\n`;
  const three = () => `${line('@napex-ask 0')}${line('3')}${line('@napex-ask 1')}`;

  it("puts Napex's answer beside the org's", async () => {
    expect(await ask({ questions: ['1 + 2'], ...fakePool({ a: three }).request })).toEqual([{ question: '1 + 2', org: '3', napex: '3', agrees: true }]);
    expect(await ask({ questions: ['1 + 1'], ...fakePool({ a: three }).request })).toMatchObject([{ org: '3', napex: '2', agrees: false }]);
  });

  it('goes on in another org when one has no debug log left', async () => {
    const { ran, request } = fakePool({ a: () => 'This org has reached its daily usage limit of apex log headers.', b: three });
    expect(await ask({ questions: ['1 + 2'], ...request })).toMatchObject([{ org: '3' }]);
    expect(ran.filter((alias) => alias === 'a').length).toBeLessThanOrEqual(2);
  });

  it('keeps the questions as a case, without those that end their script', () => {
    mkdirSync(join(dir, 'strings'));
    const asked = (question: string, org: string) => ({ question, org, napex: org, agrees: true });
    const made = keep([asked("'a'.left(1)", 'a'), asked('1 +', 'does not compile: x'), asked('System.assert(false);', 'stops the transaction: x')], 'strings', 'left-edges', '', dir);
    expect(made).toEqual({ kept: ['strings/001-left-edges.apex'], left: ['1 +', 'System.assert(false);'] });
    expect(readFileSync(join(dir, 'strings/001-left-edges.apex'), 'utf8')).toBe("// left edges\ntry { System.debug('a'.left(1)); } catch (Exception thrown0) { System.debug(thrown0); }\n");
  });
});
