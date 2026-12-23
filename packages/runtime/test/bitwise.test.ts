import { describe, expect, it } from 'vitest';
import { createRuntime } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';

const run = (apex: string) => createRuntime({ plugins: stdlib }).runAnonymous(apex).debug.map((d) => d.message);

describe('bitwise operators', () => {
  it('masks an Integer shift count to 5 bits and a Long one to 6', () => {
    expect(run(`Integer i = 1; i <<= 33; Long l = 1L; l <<= 65; System.debug(i + ' ' + l);`)).toEqual(['2 2']);
  });

  it('shifts a negative Integer right without sign for >>>=', () => {
    expect(run(`Integer i = -256; i >>>= 4; System.debug(i);`)).toEqual(['268435440']);
  });

  it('refuses to store a Long result in an Integer', () => {
    const r = createRuntime({ plugins: stdlib }).runAnonymous(`Integer i = 5; Long b = 3L; i &= b;`);
    expect(r.compileProblem).toContain('Illegal assignment from Long to Integer');
  });
});
