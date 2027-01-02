import { string, type SeedRecord, type SObjectDescribe } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { adoptRecords, createOrgRun, type Kind, type Kinds, markDml, type OrgRun, splitRun, undoPoint } from '../index.ts';
import { fakeOrgHost } from '../../../test/org-host.ts';

const widget = { name: 'Widget__c', keyPrefix: 'a01', fields: [{ name: 'Id', type: 'id' }, { name: 'Name', type: 'string' }] } as unknown as SObjectDescribe;
const seeded: SeedRecord = { sobject: 'Widget__c', id: 'a01000000000001AAA', fields: [{ name: 'Name', value: string('seeded') }] };

const host = () => fakeOrgHost({ objects: [widget], orgData: () => [seeded] });

const names = (run: OrgRun) => run.store.records.rowsOf(widget).map((r) => (r.fields.get('name')!.value as { v: string }).v);
const insert = (run: OrgRun, name: string) => run.store.records.insert(widget, new Map([['name', { name: 'Name', value: string(name) }]]));

describe('an org run', () => {
  it('holds the seed records, and takes back on a refusal what was stored since the undo point', () => {
    const run = createOrgRun(host());
    const point = undoPoint(run);
    insert(run, 'new');
    run.savepoints.push(run.store.records.mark());
    point.refuse();
    expect(names(run)).toEqual(['seeded']);
    expect(run.savepoints).toEqual([]);
  });

  it('gives the next transaction its records and its Platform Cache, and everything else fresh', () => {
    const run = createOrgRun(host());
    insert(run, 'committed');
    run.cache.values.set('org|p', new Map([['k', string('v')]]));
    run.user.runAs.push('005000000000002AAA');
    run.email.reserved = 1;
    const next = run.carry(host());
    expect(names(next)).toEqual(['seeded', 'committed']);
    expect(next.cache.values.get('org|p')!.get('k')).toEqual(string('v'));
    expect(next.cache.values).not.toBe(run.cache.values);
    expect(next.user.runAs).toEqual([]);
    expect(next.email.reserved).toBe(0);
  });

  it('hands pending DML of @TestSetup to a test method, without its savepoint, and none to the transaction after a commit', () => {
    const run = createOrgRun(host());
    markDml(run);
    run.callouts.savepoint = true;
    const pending = (next: OrgRun) => ({ dml: next.callouts.pendingDml, savepoint: next.callouts.savepoint });
    expect(pending(run.carry(host()))).toEqual({ dml: true, savepoint: false });
    expect(pending(run.carry({ ...host(), runningLive: () => true }))).toEqual({ dml: false, savepoint: false });
  });

  it('gives its records as a snapshot to a run over an edited schema', () => {
    const run = createOrgRun(host());
    insert(run, 'kept');
    const split = splitRun(run)!;
    const next = createOrgRun(host());
    expect(adoptRecords(next, split.records)).toEqual([]);
    expect(names(next)).toEqual(['seeded', 'kept']);
  });
});

describe('a kind of org state', () => {
  it('does not compile without saying how it is undone and carried', () => {
    // @ts-expect-error: no undo
    const noUndo: Kind<number> = { fresh: () => 0, carry: 'fresh' };
    // @ts-expect-error: no carry
    const noCarry: Kind<number> = { fresh: () => 0, undo: 'stays' };
    // @ts-expect-error: state added to the run without its kind
    const forgotten: Kinds<{ counted: number; added: number }> = { counted: { fresh: () => 0, undo: 'stays', carry: 'fresh' } };
    expect([noUndo, noCarry, forgotten]).toHaveLength(3);
  });
});
