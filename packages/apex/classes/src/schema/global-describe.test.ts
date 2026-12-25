import { describe, expect, it } from 'vitest';
import { connectedPorts } from '@napex/project';
import { createRuntime } from '@napex/apex-interpreter';
import { builtInClasses } from '@napex/apex-classes';

const run = (apex: string) => createRuntime({ nativeClasses: builtInClasses, ...connectedPorts() }).runAnonymous(apex).notImplemented ?? '';

describe('Schema.getGlobalDescribe() map', () => {
  for (const change of ["m.put('x', null)", "m.remove('account')", 'm.clear()', "m.keySet().remove('account')"]) {
    it(`stops on ${change} with a named gap`, () => {
      expect(run(`Map<String, Schema.SObjectType> m = Schema.getGlobalDescribe(); ${change};`)).toContain('Schema.getGlobalDescribe()');
    });
  }
});
