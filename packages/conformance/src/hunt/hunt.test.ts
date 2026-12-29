import { expect, it } from 'vitest';
import type { CompileProblem } from '../recordings.ts';
import { probesOf, type Grid } from './grid.ts';
import { differenceGroups, patternOf, ruleOf, shownGroups } from './groups.ts';
import { settle, type Unit } from './settle.ts';

const LISTS = { types: { first: ['Integer', 'Account'], second: ['Long'], helpers: ['public class Sb_P {}'] } };
const GRID: Grid = { about: '', first: { T: '@types', V: ['1'] }, second: { T: '@types', V: ['2'] }, methods: { pair: 'void m({T} a) { a = {V}; }', plain: 'void m() { }' } };

it('fills every slot with every value, and asks a question both sets share only in the first', () => {
  expect(probesOf(GRID, LISTS).map((p) => `${p.set}: ${p.text}`)).toEqual(['first: void m(Integer a) { a = 1; }', 'first: void m(Account a) { a = 1; }', 'second: void m(Long a) { a = 2; }', 'first: void m() { }']);
});

it('refuses two sets with other slots, and a list that is not there', () => {
  expect(() => probesOf({ ...GRID, second: { T: '@types' } }, LISTS)).toThrow('the two sets fill different slots: V');
  expect(() => probesOf({ ...GRID, first: { T: '@nope', V: ['1'] } }, LISTS)).toThrow('slot T of the first set has no values');
});

const compilerThatStopsAtSyntax = (units: Unit[]): Map<string, CompileProblem[]> =>
  new Map(
    units.map(({ name, body }) => {
      const lines = body.split('\n');
      const syntax = lines.findIndex((l) => l.includes('syntax'));
      const wrong = lines.flatMap((l, i) => (l.includes('wrong') ? [{ message: `wrong in ${name}`, line: i + 1 }] : []));
      return [name, syntax >= 0 ? [{ message: 'Unexpected token', line: syntax + 1 }] : wrong];
    }),
  );

it('finds the errors that a syntax error of the same class hides', async () => {
  const texts = ['syntax one', 'syntax two', 'wrong one', 'wrong two', ...Array.from({ length: 300 }, (_, i) => `right ${i}`)].map((t) => `void m() { ${t}; }`);
  const answers = await settle(texts.map((text) => ({ form: 'method', text })), compilerThatStopsAtSyntax);
  expect(answers.size).toBe(304);
  expect([...answers].filter(([, a]) => a.refused).map(([text, a]) => [text, a.refused])).toEqual(
    expect.arrayContaining([['void m() { syntax one; }', 'Unexpected token'], ['void m() { syntax two; }', 'Unexpected token'], ['void m() { wrong one; }', 'wrong in {C}'], ['void m() { wrong two; }', 'wrong in {C}']]),
  );
  expect([...answers.values()].filter((a) => a.refused)).toHaveLength(4);
});

it('settles a refusal that names no line, such as a Gap, down to its own question', async () => {
  const judge = (units: Unit[]) => new Map(units.map(({ name, body }) => [name, body.includes('gap') ? [{ message: 'Gap: not built', line: null }] : []]));
  const answers = await settle(['gap', 'a', 'b', 'c'].map((t) => ({ form: 'method', text: `void m() { ${t}(); }` })), judge);
  expect([...answers].filter(([, a]) => a.refused).map(([text]) => text)).toEqual(['void m() { gap(); }']);
});

it('compares a whole class with every message and its line', async () => {
  const text = 'public class {C} {\n  wrong\n  wrong\n}';
  expect((await settle([{ form: 'class', text }], compilerThatStopsAtSyntax)).get(text)).toEqual({ refused: '2: wrong in {C} and 3: wrong in {C}', alone: true });
});

it('names the slot a message repeats, and the last line of a SOQL message', () => {
  expect(patternOf('Must be of type exception: Map<String,String>', '', { T: 'Map<String, String>' })).toBe('Must be of type exception: {T}');
  expect(patternOf('Must be of type exception: System.LoggingLevel', '', { T: 'LoggingLevel', A: 'Exception' })).toBe('Must be of type exception: System.{T}');
  expect(patternOf("\nSELECT Nope FROM Account\n       ^\nNo such column 'Nope' on entity 'Account'", "([SELECT Nope FROM Account])")).toBe("No such column '…' on entity '…'");
});

it('joins the values that share an answer into one rule', () => {
  const cell = (T: string, U: string, answer: string) => ({ slots: { T, U }, answer });
  expect(ruleOf([cell('A', 'A', 'accepted'), cell('A', 'B', 'refused'), cell('B', 'A', 'refused'), cell('B', 'B', 'accepted')])).toEqual(['  T = A', '    U = (same as T)  →  accepted', '    U = B  →  refused', '  T = B', '    U = A  →  refused', '    U = (same as T)  →  accepted']);
  expect(ruleOf([cell('A', 'C', 'refused'), cell('A', 'D', 'refused'), cell('B', 'C', 'refused'), cell('B', 'D', 'refused')])).toEqual(['  T = any of 2', '    U = any of 2  →  refused']);
});

it('puts valid code that only Napex refuses before larger groups', () => {
  const differ = (kind: 'napexMisses' | 'napexRefusesWrongly', T: string) => ({ kind, template: 'catch', slots: { T }, text: `catch (${T} e)`, org: kind === 'napexMisses' ? `not an exception: ${T}` : null, napex: kind === 'napexMisses' ? null : 'refused' });
  const lines = shownGroups(differenceGroups([differ('napexMisses', 'Id'), differ('napexMisses', 'Blob'), differ('napexRefusesWrongly', 'DmlException')]));
  expect(lines.filter((l) => /^\d/.test(l))).toEqual(['1. 1 × ONLY NAPEX REFUSES, catch', '2. 2 × only the org refuses, catch']);
  expect(lines).toContain('     T: Id | Blob');
});
