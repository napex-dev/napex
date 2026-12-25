import { describe, expect, it } from 'vitest';
import { createOrgRun, releaseSavepoint, rollback, setSavepoint } from '../index.ts';
import { fakeOrgHost } from '../../../test/org-host.ts';

const run = () => createOrgRun(fakeOrgHost());
const loc = { file: 'T.cls', line: 1, col: 1 };

describe('savepoints', () => {
  it('count a DML statement each, and are gone once released or passed by a rollback', () => {
    const org = run();
    const point = setSavepoint(org, loc);
    rollback(org, point, loc);
    releaseSavepoint(org, point, loc);
    expect(() => rollback(org, point, loc)).toThrow('Savepoint does not exist in this context');
    expect(org.limits.contexts.at(-1)!.dmlStatements).toBe(3);
  });

  it('are told apart when nothing changed between them', () => {
    const org = run();
    const first = setSavepoint(org, loc);
    const second = setSavepoint(org, loc);
    releaseSavepoint(org, first, loc);
    expect(() => rollback(org, second, loc)).toThrow('Savepoint does not exist in this context');
  });
});
