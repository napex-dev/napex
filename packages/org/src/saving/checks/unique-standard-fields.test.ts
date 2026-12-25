import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const suite: SObjectDescribe = {
  name: 'ApexTestSuite',
  keyPrefix: '05F',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'TestSuiteName', type: 'string', createable: true, updateable: true, unique: true },
  ],
};

const run = (body: string) => {
  const runtime = orgRuntime({ objects: [suite] });
  runtime.loadClass(`@IsTest private class T { @IsTest static void t() { ${body} } }`, 'T.cls');
  return runtime.runTests('T').methods.map((m) => [m.outcome, m.notImplemented ?? m.message]);
};

describe('a standard field the schema marks unique and no recording covers', () => {
  it('saves distinct values', () => {
    expect(run(`insert new List<ApexTestSuite>{ new ApexTestSuite(TestSuiteName = 'a'), new ApexTestSuite(TestSuiteName = 'b') };`)).toEqual([['Pass', null]]);
  });

  it('stops with a Gap on a second record with the same value', () => {
    expect(run(`insert new ApexTestSuite(TestSuiteName = 'a'); insert new ApexTestSuite(TestSuiteName = 'A');`)).toEqual([['Fail', expect.stringContaining('a second ApexTestSuite with the same TestSuiteName')]]);
  });
});
