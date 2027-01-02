// The checker reports only what it is sure of: a run that knows less may miss a compile error, but never adds one.

import { describe, expect, it } from 'vitest';
import { compileProblems } from './compile-case.ts';
import { listCases } from './kinds.ts';
import type { Knowledge } from './local/case-runtime.ts';

const cases = listCases('compile/').map((c) => ({ c, compiling: new Set(compileProblems(c).flatMap(({ name, problem }) => (problem ? [] : [name]))) }));

describe('a class that compiles still compiles', () => {
  it.each<Knowledge>(['labels', 'flows', 'orgTypes', 'names'])('when the checker is not given %s', (unknown) => {
    const added = cases.flatMap(({ c, compiling }) => compileProblems(c, unknown).flatMap(({ name, problem }) => (problem && compiling.has(name) ? [`${c.id} ${name}: ${problem.message}`] : [])));
    expect(added).toEqual([]);
  });
});
