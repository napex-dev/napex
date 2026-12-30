import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TestMethodResult } from '@napex/apex-interpreter';
import { expect, it } from 'vitest';
import { PendingDeployError } from '../scratch-orgs/deploy.ts';
import type { ScratchOrg } from '../scratch-orgs/scratch-org.ts';
import { answerFolders, answersTo, cacheAnswers, readKept, writeKept, type Answer } from './answers.ts';
import { askChunk, askPool } from './ask-org.ts';
import { chunksOf, packageOfChunk, testClassesOf } from './chunks.ts';
import { compared, differenceLines, refusalLines } from './compare.ts';
import { keep, keptProblems, settle } from './keep.ts';
import { nameOf, neededBy, readQuestions, type Needed, type Question } from './questions.ts';

const NOTHING: Needed = { flows: new Map(), classes: new Map(), metadata: new Map() };

const question = (flow: string, run: string, more: Partial<Question> = {}): Question => ({ ticket: 1, flow: `Hq_1_${flow}`, run, code: `Hq_T.go('${flow}');`, xml: `<Flow>${flow}</Flow>`, key: `${flow}-${run}`, needed: NOTHING, ...more });

const said = (text: string, asked = '2026-12-30T10:00:00.000Z'): Answer => ({ asked, said: text });

const folders = () => {
  const root = mkdtempSync(join(tmpdir(), 'napex-flow-answers-'));
  return { cache: join(root, 'cache'), kept: join(root, 'kept') };
};

const lockDir = mkdtempSync(join(tmpdir(), 'napex-flow-locks-'));

const passed = (message: string): TestMethodResult => ({ name: 'q0', outcome: 'Fail', message: `Hq_T.AnswerException: ${message}`, stackTrace: '' });

interface FakeOrg {
  problems?: (files: string) => { name: string; problem: string; line?: number }[];
  pending?: boolean;
}

function fakeOrg(targetOrg: string, { problems = () => [], pending = false }: FakeOrg = {}) {
  const deploys: string[] = [];
  let cancelled = false;
  const org = {
    targetOrg,
    orgId: `${targetOrg}-${Math.random()}`,
    apiVersion: '68.0',
    isScratchOrg: true,
    soap: (_api: string, body: string) => {
      if (body.startsWith('<deploy>')) {
        deploys.push(Buffer.from(/<ZipFile>(.*)<\/ZipFile>/.exec(body)![1]!, 'base64').toString('latin1'));
        return Promise.resolve('<id>0Af1</id>');
      }
      if (body.startsWith('<cancelDeploy>')) return Promise.resolve(String((cancelled = true)));
      if (pending) return Promise.resolve(cancelled ? '<done>true</done><status>Canceled</status>' : '<done>false</done><status>Pending</status>');
      const failures = problems(String(deploys.length)).map((p) => `<componentFailures><fullName>${p.name}</fullName><lineNumber>${p.line ?? 1}</lineNumber><problem>${p.problem}</problem></componentFailures>`);
      return Promise.resolve(`<done>true</done><status>${failures.length ? 'SucceededPartial' : 'Succeeded'}</status>${failures.join('')}`);
    },
    rest: (path: string, body?: { tests: { className: string }[] }) =>
      Promise.resolve(path.includes('runTests') ? { successes: [], failures: Array.from({ length: 40 }, (_, i) => ({ methodName: `q${i}`, message: `Hq_T.AnswerException: ${body!.tests[0]!.className} q${i}` })) } : { records: [] }),
  };
  return { org: org as unknown as ScratchOrg, deploys };
}

it('shares the flows out in chunks, and the runs of one flow stay together', () => {
  const asked = ['A', 'B', 'C'].flatMap((flow) => [question(flow, 'one'), question(flow, 'two')]);
  expect(chunksOf(asked, 2).map((c) => c.questions.map(nameOf))).toEqual([['A/one', 'A/two', 'B/one', 'B/two'], ['C/one', 'C/two']]);
});

it('takes along the flows, classes and metadata a question names, and those they name', () => {
  const all: Needed = {
    flows: new Map([['Hq_Kid', '<Flow>Hq_Act</Flow>'], ['Hq_Other', '<Flow/>']]),
    classes: new Map([['Hq_Act', 'class Hq_Act { Hq_Box box; }'], ['Hq_Box', 'class Hq_Box {}'], ['Hq_Unused', 'class Hq_Unused {}']]),
    metadata: new Map([['Hq_Note', { path: 'n', type: 'T', member: 'Hq_Note', xml: '' }]]),
  };
  const needed = neededBy(['<Flow>Hq_Kid</Flow>'], all);
  expect([[...needed.flows.keys()], [...needed.classes.keys()], [...needed.metadata.keys()]]).toEqual([['Hq_Kid'], ['Hq_Act', 'Hq_Box'], []]);
  const [chunk] = chunksOf([question('A', 'one', { needed })]);
  expect(packageOfChunk(chunk!, testClassesOf(chunk!)).members).toEqual({ ApexClass: ['Hq_T', 'Hq_Act', 'Hq_Box', 'Hq_R0_0'], Flow: ['Hq_Kid', 'Hq_1_A'] });
});

it('keeps the reason of a refused flow and the answers of the others', async () => {
  const { org } = fakeOrg('one', { problems: () => [{ name: 'Hq_1_B', problem: 'no such field' }] });
  const [chunk] = chunksOf([question('A', 'one'), question('B', 'one')]);
  const given = await askChunk(org, chunk!);
  expect([...given].map(([q, a]) => [nameOf(q), 'said' in a ? a.said : a.refused])).toEqual([['B/one', 'no such field'], ['A/one', 'Hq_R0_0 q0']]);
});

it('asks a test class again without the one run that does not compile', async () => {
  const { org, deploys } = fakeOrg('one', { problems: (deploy) => (deploy === '1' ? [{ name: 'Hq_R0_0', problem: 'Unexpected token', line: 4 }] : []) });
  const [chunk] = chunksOf([question('A', 'one'), question('A', 'wrong'), question('A', 'three')]);
  const given = await askChunk(org, chunk!);
  expect(deploys).toHaveLength(2);
  expect(new Map([...given].map(([q, a]) => [q.run, 'said' in a ? a.said : a.refused]))).toEqual(new Map([['wrong', 'does not compile: Unexpected token'], ['one', 'Hq_R0_0 q0'], ['three', 'Hq_R0_0 q1']]));
});

it('stops when the org refuses what questions need, so that no answer rests on it', async () => {
  const { org } = fakeOrg('one', { problems: () => [{ name: 'Hq_T', problem: 'broken helper' }] });
  await expect(askChunk(org, chunksOf([question('A', 'one')])[0]!)).rejects.toThrow('the org refuses Hq_T, which questions need: broken helper');
});

it('gives up on an org that leaves its deploy pending', async () => {
  const { org } = fakeOrg('one', { pending: true });
  await expect(askChunk(org, chunksOf([question('A', 'one')])[0]!, 0)).rejects.toThrow(PendingDeployError);
});

it('answers every chunk over the pool, and names the chunk that failed', async () => {
  const asked = Array.from({ length: 65 }, (_, i) => question(`F${i}`, 'one'));
  const answered = new Map<Question, Answer>();
  const pool = [fakeOrg('one').org, fakeOrg('two').org];
  expect(await askPool(pool, asked, { log: () => {}, answered: (given) => given.forEach((a, q) => answered.set(q, a)) }, { lockDir })).toEqual([]);
  expect(answered.size).toBe(65);
  const refusing = [fakeOrg('three', { problems: () => [{ name: 'Hq_T', problem: 'broken' }] }).org];
  expect(await askPool(refusing, asked.slice(0, 1), { log: () => {}, answered: () => {} }, { lockDir })).toEqual(['chunk 1 in three: the org refuses Hq_T, which questions need: broken']);
});

it('hands the chunk of an org that leaves it pending to another org', async () => {
  const lines: string[] = [];
  const answered: string[] = [];
  const pool = [fakeOrg('stuck', { pending: true }).org, fakeOrg('free').org];
  const asked = Array.from({ length: 31 }, (_, i) => question(`F${i}`, 'one'));
  expect(await askPool(pool, asked, { log: (line) => lines.push(line), answered: (given) => answered.push(...[...given.keys()].map(nameOf)) }, { mostPendingMs: 0, restMs: 50, lockDir })).toEqual([]);
  expect(answered).toHaveLength(31);
  expect(lines.filter((line) => line.startsWith('stuck left a deploy pending'))[0]).toContain('goes to another org');
});

it('finds an answer by the key of its question, so a changed question is unasked and the newest answer wins', () => {
  const at = folders();
  const q = question('A', 'one');
  cacheAnswers(new Map([[q, said('old')]]), at);
  cacheAnswers(new Map([[question('A', 'two'), said('other')]]), at);
  expect(answersTo([q, { ...q, key: 'changed' }], at)).toEqual(new Map([[q, said('old')]]));
  writeKept(1, { open: {}, answers: { 'A/one': { key: q.key, ...said('new', '2026-12-31T10:00:00.000Z') } } }, at);
  expect(answersTo([q], at).get(q)).toEqual(said('new', '2026-12-31T10:00:00.000Z'));
});

it('compares without Ids and error numbers, and tells a Gap and a difference in limits alone from a wrong answer', () => {
  const q = question('A', 'one');
  const kindOf = (org: string, napex: TestMethodResult | Error) => compared(q, org, napex).kind;
  expect(kindOf('Id 001000000000001AAA Error ID: 12-34 (5)', passed('Id 001000000000002AAA Error ID: 9-9 (-1)'))).toBe('same');
  expect(kindOf('a\nlimits: queries 1', passed('a\nlimits: queries 2'))).toBe('limits');
  expect(kindOf('a', passed('b'))).toBe('differs');
  expect(kindOf('a', { ...passed(''), notImplemented: 'not implemented: Loop' })).toBe('gap');
  expect(kindOf('a', new Error('does not compile'))).toBe('crash');
});

it('groups the differences and refusals of one cause, the largest first', () => {
  const differs = (flow: string, org: string) => compared(question(flow, 'one'), org, passed('vOut = null'));
  expect(differenceLines([differs('A', 'vOut = yes'), differs('B', 'vOut = 1.5'), differs('C', 'vOut = 22')])).toEqual(['   2x differs: org vOut = 1.5  napex vOut = null', '      in B/one, C/one', '   1x differs: org vOut = yes  napex vOut = null', '      in A/one']);
  expect(refusalLines(new Map([[question('A', 'one'), 'Hq_1_A is bad'], [question('B', 'one'), 'Hq_1_B is bad']]))).toEqual(['   2x the org refuses: <flow> is bad', '      in A/one, B/one']);
});

it('keeps answers with what is open, and names a question that changed, got worse or got better', async () => {
  const at = folders();
  const { questions } = await readQuestions();
  const [first, second] = questions.filter((q) => q.ticket === 247 && q.flow === 'Hq_247_Equal_Area_caught');
  expect(() => keep([first!], at)).toThrow('the org has not answered 1 questions: Hq_247_Equal_Area_caught/text');
  cacheAnswers(new Map([[first!, said('something else')], [second!, { asked: '2026-12-30T10:00:00.000Z', refused: 'no' }]]), at);
  expect(keep([first!, second!], at)).toEqual([{ ticket: 247, answers: 2, open: 1 }]);
  expect(keptProblems([first!, second!], at)).toEqual([]);
  expect(keptProblems([first!, { ...second!, key: 'changed' }], at)).toEqual(['#247 Equal_Area_caught/nothing: has changed since the kept answers']);
  const kept = readKept(247, at)!;
  writeKept(247, { ...kept, open: {} }, at);
  expect(keptProblems([first!, second!], at)).toEqual(['#247 Equal_Area_caught/text: is "differs" and is kept as "same"']);
});

it('settles what got better and leaves what got worse as it was', async () => {
  const at = folders();
  const own = (await readQuestions()).questions.filter((q) => q.ticket === 247 && q.flow === 'Hq_247_Equal_Area_caught');
  cacheAnswers(new Map(own.map((q) => [q, said('something else')])), at);
  keep(own, at);
  const kept = readKept(247, at)!;
  const [first, second, third] = own.map(nameOf);
  writeKept(247, { ...kept, open: { [first!]: 'crash', [second!]: 'differs', [third!]: 'gap' } }, at);
  expect(settle(own, at)).toEqual({ better: 1, worse: [`#247 ${third}: is "differs" and is kept as "gap"`] });
  expect(readKept(247, at)!.open).toEqual({ [first!]: 'differs', [second!]: 'differs', [third!]: 'gap' });
});

it('has no question the flow format refuses', async () => {
  expect((await readQuestions()).problems).toEqual([]);
});

it('answers every kept question as the org did, apart from those listed as open', async () => {
  expect(keptProblems((await readQuestions()).questions, answerFolders()), 'after a fix: npm run -s flow-hunt -- settle').toEqual([]);
});
