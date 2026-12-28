import { describe, expect, it } from 'vitest';
import { projectFolder, testRun } from '../../test/project-folder.ts';

const CLASSES = 'force-app/main/default/classes';
const FACTORY = { [`${CLASSES}/Factory.cls`]: '@IsTest class Factory { static void make() {} }' };
const PASSES = { [`${CLASSES}/PassTest.cls`]: '@IsTest class PassTest { @IsTest static void t() {} }' };

describe('a test class without test methods', () => {
  it('does not fail a run that found it itself', async () => {
    const { passed, summary } = await testRun(projectFolder({ ...FACTORY, ...PASSES }), '', { targets: [], all: true });
    expect([passed, summary.empty]).toEqual([true, 1]);
  });

  it('fails a run that names it', async () => {
    expect((await testRun(projectFolder({ ...FACTORY, ...PASSES }), '', { targets: ['Factory', 'PassTest'] })).passed).toBe(false);
  });

  it('is no pass when nothing else ran', async () => {
    expect((await testRun(projectFolder(FACTORY), '', { targets: [], all: true })).passed).toBe(false);
  });
});
