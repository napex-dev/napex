import { describe, expect, it } from 'vitest';
import { createRuntime } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';

const run = (apex: string) => createRuntime({ plugins: stdlib }).runAnonymous(apex).debug.map((d) => d.message);

describe('Decimal /', () => {
  it('keeps 33 significant digits of a non-terminating quotient', () => {
    expect(run(`Decimal q = Decimal.valueOf(1) / 3; System.debug(q + ' ' + q.scale());`)).toEqual(['0.333333333333333333333333333333333 33']);
  });

  it('keeps the implied scale of an exact quotient', () => {
    expect(run(`Decimal q = 1.50 / 2; System.debug(q + ' ' + q.scale());`)).toEqual(['0.75 2']);
  });
});
