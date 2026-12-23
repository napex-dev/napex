import { describe, expect, it } from 'vitest';
import { createRuntime } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';

const run = (apex: string) => createRuntime({ plugins: stdlib }).runAnonymous(apex).notImplemented ?? '';

describe('Schema.getGlobalDescribe() map', () => {
  for (const change of ["m.put('x', null)", "m.remove('account')", 'm.clear()', "m.keySet().remove('account')"]) {
    it(`stops on ${change} with a named gap`, () => {
      expect(run(`Map<String, Schema.SObjectType> m = Schema.getGlobalDescribe(); ${change};`)).toContain('Schema.getGlobalDescribe()');
    });
  }
});
