import { describe, expect, it } from 'vitest';
import { parseFilterLogic, type FilterOps } from '../src/index.ts';

/** The logic written back with every operation in brackets, so a row shows how it was read. */
const written: FilterOps<string> = {
  item: (index) => String(index + 1),
  not: (a) => `(NOT ${a})`,
  and: (a, b) => `(${a} AND ${b})`,
  or: (a, b) => `(${a} OR ${b})`,
};

const read: [logic: string, as: string][] = [
  ['1', '1'],
  ['1 AND 2', '(1 AND 2)'],
  ['1 or 2 Or 3', '((1 OR 2) OR 3)'],
  ['1 AND (2 OR 3)', '(1 AND (2 OR 3))'],
  ['(1 AND 2) OR 3', '((1 AND 2) OR 3)'],
  ['1 OR 2 AND 3', '(1 OR (2 AND 3))'],
  ['1 AND 2 OR 3', '((1 AND 2) OR 3)'],
  ['NOT 1', '(NOT 1)'],
  ['not 1 AND 2', '((NOT 1) AND 2)'],
  ['NOT (1 OR 2)', '(NOT (1 OR 2))'],
  ['1 AND NOT NOT 3', '(1 AND (NOT (NOT 3)))'],
  [' ((1))AND(3) ', '(1 AND 3)'],
  ['1 AND 1', '(1 AND 1)'],
];

const refused = ['', '  ', 'and', 'NOT', '(1 AND 2', '1 AND 2)', '()', '1 AND', 'OR 1', '1 2', '1 (2)', '1 NOT 2', '1 XOR 2', '1 && 2', '1 AND 2;', '-1', '1.5', '0', '4', '1 OR 4'];

describe('filter logic over three items', () => {
  it.each(read)('reads %j as %s', (logic, as) => {
    expect(parseFilterLogic(logic, 3)?.(written)).toBe(as);
  });

  it.each(refused)('refuses %j', (logic) => {
    expect(parseFilterLogic(logic, 3)).toBeUndefined();
  });

  it('asks for every item it names, left to right, each time it is evaluated', () => {
    const logic = parseFilterLogic('2 OR (1 AND 3)', 3)!;
    for (const holds of [true, false]) {
      const asked: number[] = [];
      expect(logic<boolean>({ item: (i) => (asked.push(i), holds), not: (a) => !a, and: (a, b) => a && b, or: (a, b) => a || b })).toBe(holds);
      expect(asked).toEqual([1, 0, 2]);
    }
  });
});
