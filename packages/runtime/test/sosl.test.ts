import { describe, expect, it } from 'vitest';
import { parseSosl } from '@napex/parser';
import { createRuntime } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';

const run = (apex: string) => createRuntime({ plugins: stdlib }).runAnonymous(apex);

describe('SOSL scope and clauses', () => {
  it('parses the scope and the WITH and LIMIT clauses', () => {
    const s = parseSosl(`FIND 'x' IN NAME FIELDS RETURNING Account(Name) WITH SPELL_CORRECTION = false LIMIT 2`);
    expect(s.scope).toBe('NAME');
    expect(s.clauses).toEqual([{ kind: 'spellCorrection', on: false }, { kind: 'limit', n: 2 }]);
  });

  it('carries the same scope for inline SOSL and a string', () => {
    expect(parseSosl(`FIND 'x' RETURNING Account`).scope).toBeNull();
    expect(run(`List<List<SObject>> r = [FIND 'x' IN NAME FIELDS RETURNING Account];`).notImplemented ?? '').toContain('SOSL outside a test');
    expect(run(`List<List<SObject>> r = Search.query('FIND \\'x\\' IN NAME FIELDS RETURNING Account');`).notImplemented ?? '').toContain('SOSL outside a test');
  });

  it('answers empty only for the recorded shape', () => {
    expect(run(`System.debug([FIND 'x' IN ALL FIELDS RETURNING Account(Name)].size());`).debug.map((d) => d.message)).toEqual(['1']);
  });
});
