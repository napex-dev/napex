import { idSuffix, string, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { describe, expect, it } from 'vitest';
import { RUNNING_USER_ID } from '../src/userinfo.ts';
import { createOrgStore, type SeedInput, type StoredFields } from '../src/record-store.ts';

const field = (name: string, extra: object = {}) => ({ name, type: 'string', ...extra }) as unknown as SObjectDescribe['fields'][number];
const account = { name: 'Account', keyPrefix: '001', fields: [field('Id'), field('Name')] } as SObjectDescribe;
const line = {
  name: 'Line__c',
  keyPrefix: 'a01',
  fields: [field('Id'), field('Account__c', { cascadeDelete: true }), field('Qty__c')],
} as SObjectDescribe;
const note = { name: 'Note__c', keyPrefix: 'a02', fields: [field('Id'), field('Line__c', { cascadeDelete: true })] } as SObjectDescribe;

const fieldsOf = (o: Record<string, string>): StoredFields => new Map(Object.entries(o).map(([k, v]) => [k.toLowerCase(), { name: k, value: string(v) }]));
const seedRow = (d: SObjectDescribe, id: string, o: Record<string, string>): SeedInput => ({
  describe: d,
  id,
  fields: Object.entries({ Id: id, ...o }).map(([name, v]) => ({ name, value: string(v) })),
});
const A1 = '0015B1000000001AAA';
const A2 = '0015B1000000002AAA';
const L1 = 'a015B1000000001AAA';
const val = (s: { get(id: string): { fields: StoredFields } | undefined }, id: string, f: string): Value | undefined => s.get(id)?.fields.get(f)?.value;
const ids = (rows: readonly { fields: StoredFields }[]) => rows.map((r) => (r.fields.get('id')!.value as { v: string }).v);

const seed = () => [seedRow(account, A1, { Name: 'One' }), seedRow(account, A2, { Name: 'Two' }), seedRow(line, L1, { Account__c: A1, Qty__c: '1' })];

describe('rollback', () => {
  it('restores reads exactly after updates, deletes and purges of seed records', () => {
    const s = createOrgStore(seed());
    const before = s.mark();
    s.update(A1, (f) => f.set('name', { name: 'Name', value: string('Changed') }));
    s.delete(A2);
    s.purge(L1);
    s.insert(account, fieldsOf({ Name: 'Three' }));
    s.rollback(before);
    expect(ids(s.rowsOf(account))).toEqual([A1, A2]);
    expect(val(s, A1, 'name')).toEqual(string('One'));
    expect(s.get(A2)?.deleted).toBe(false);
    expect(s.get(L1)).toBeDefined();
    expect(s.rowsOf(account, { deleted: true })).toHaveLength(2);
  });

  it('undoes everything after an earlier mark, whatever was marked since', () => {
    const s = createOrgStore(seed());
    const first = s.mark();
    s.delete(A1);
    const second = s.mark();
    s.delete(A2);
    s.rollback(first);
    expect(ids(s.rowsOf(account))).toEqual([A1, A2]);
    s.rollback(second);
    expect(ids(s.rowsOf(account))).toEqual([A2]);
    s.rollback(first);
    expect(ids(s.rowsOf(account))).toEqual([A1, A2]);
  });

  it('goes back and forward between marks with the order of the rows, purged ones included', () => {
    const s = createOrgStore(seed());
    const names = () => s.rowsOf(account).map((r) => (r.fields.get('name')!.value as { v: string }).v);
    const [b, c, d] = ['B', 'C', 'D'].map((n) => s.insert(account, fieldsOf({ Name: n })));
    const three = s.mark();
    s.purge(c!);
    const without = s.mark();
    s.insert(account, fieldsOf({ Name: 'E' }));
    s.update(b!, (f) => f.set('name', { name: 'Name', value: string('B2') }));
    s.delete(d!);
    const last = s.mark();
    for (let i = 0; i < 2; i++) {
      s.rollback(three);
      expect(names()).toEqual(['One', 'Two', 'B', 'C', 'D']);
      s.rollback(last);
      expect(names()).toEqual(['One', 'Two', 'B2', 'E']);
      s.rollback(without);
      expect(names()).toEqual(['One', 'Two', 'B', 'D']);
    }
  });
});

describe('layers', () => {
  it('keeps two stores built from one seed apart', () => {
    const list = seed();
    const a = createOrgStore(list);
    const b = createOrgStore(list);
    a.update(A1, (f) => f.set('name', { name: 'Name', value: string('Changed') }));
    a.delete(A2);
    a.insert(account, fieldsOf({ Name: 'New' }));
    expect(val(b, A1, 'name')).toEqual(string('One'));
    expect(ids(b.rowsOf(account))).toEqual([A1, A2]);
  });

  it('gives a copy no later change of the original', () => {
    const a = createOrgStore(seed());
    a.update(A1, (f) => f.set('name', { name: 'Name', value: string('Setup') }));
    const b = a.copy();
    a.update(A1, (f) => f.set('name', { name: 'Name', value: string('Later') }));
    a.delete(A2);
    expect(val(b, A1, 'name')).toEqual(string('Setup'));
    expect(ids(b.rowsOf(account))).toEqual([A1, A2]);
    b.delete(A1);
    expect(a.get(A1)?.deleted).toBe(false);
  });

  it('hands update a private copy: a record read before is not changed', () => {
    const s = createOrgStore(seed());
    const read = s.get(A1)!;
    s.update(A1, (f) => (f.get('name')!.value = string('Mutated')));
    expect(read.fields.get('name')!.value).toEqual(string('One'));
    expect(val(s, A1, 'name')).toEqual(string('Mutated'));
  });

  it('keeps the order rows were stored in when a seed record is updated', () => {
    const s = createOrgStore(seed());
    const n = s.insert(account, fieldsOf({ Id: 'x', Name: 'New' }), { id: '0015B0000000009AAA' });
    s.update(A1, (f) => f.set('name', { name: 'Name', value: string('Changed') }));
    expect(s.rowsOf(account).map((r) => r.fields.get('name')!.value)).toEqual([string('Changed'), string('Two'), string('New')]);
    expect(n).toBe('0015B0000000009AAA');
  });
});

describe('copying cost', () => {
  it('copies nothing of a large seed to mark, rollback or copy', () => {
    const big = Array.from({ length: 300_000 }, (_, i) => seedRow(account, `001${String(i).padStart(12, '0')}AAA`, { Name: 'n' }));
    const s = createOrgStore(big);
    for (let i = 0; i < 3; i++) {
      s.rollback(s.mark());
      expect(s.copy().runSize()).toBe(0);
    }
    expect(s.runSize()).toBe(0);
    expect(s.rowsOf(account)).toHaveLength(300_000);
  });

  it('copies what the run changed, no more', () => {
    const s = createOrgStore(seed());
    s.update(A2, (f) => f.set('name', { name: 'Name', value: string('x') }));
    const once = s.copy().runSize();
    expect(once).toBeGreaterThan(0);
    s.update(A2, (f) => f.set('name', { name: 'Name', value: string('y') }));
    expect(s.copy().runSize()).toBe(once);
  });

  it('forgets a purged record, in the indexes too', () => {
    const s = createOrgStore(seed());
    const id = s.insert(line, fieldsOf({ Account__c: A2 }));
    s.purge(id);
    expect(s.runSize()).toBe(0);
    s.update(L1, (f) => f.set('qty__c', { name: 'Qty__c', value: string('2') }));
    s.purge(L1);
    // The purged seed record is the one entry left.
    expect(s.runSize()).toBe(1);
  });

  it('forgets the master a record no longer names', () => {
    const s = createOrgStore(seed());
    s.update(L1, (f) => f.set('account__c', { name: 'Account__c', value: string(A2) }));
    const moved = s.runSize();
    s.update(L1, (f) => f.set('account__c', { name: 'Account__c', value: string(A1) }));
    expect(s.runSize()).toBe(moved);
    expect(s.delete(A2)).toEqual([A2]);
  });
});

describe('the seed layer', () => {
  it('is frozen: a stored seed record refuses a change in place', () => {
    const s = createOrgStore(seed());
    const rec = s.rowsOf(account)[0]! as { fields: StoredFields; deleted: boolean };
    expect(() => rec.fields.set('name', { name: 'Name', value: string('x') })).toThrow();
    expect(() => {
      rec.deleted = true;
    }).toThrow();
    expect(val(s, A1, 'name')).toEqual(string('One'));
  });
});

describe('delete and undelete', () => {
  const tree = () => {
    const s = createOrgStore([...seed(), seedRow(note, 'a025B1000000001AAA', { Line__c: L1 })]);
    return s;
  };

  it('cascades through master-detail and reports every Id deleted', () => {
    const s = tree();
    expect(s.delete(A1)).toEqual([A1, L1, 'a025B1000000001AAA']);
    expect(s.rowsOf(line)).toEqual([]);
    expect(s.rowsOf(line, { deleted: true })).toHaveLength(1);
    expect(s.delete(A1)).toEqual([]);
  });

  it('cascades through records inserted by the run', () => {
    const s = createOrgStore(seed());
    const l2 = s.insert(line, fieldsOf({ Account__c: A2 }));
    expect(s.delete(A2)).toEqual([A2, l2]);
  });

  it('restores exactly the children the delete cascaded to', () => {
    const s = tree();
    const l2 = s.insert(line, fieldsOf({ Account__c: A1 }));
    expect(s.delete(l2)).toEqual([l2]);
    s.delete(A1);
    expect(s.undelete(A1).sort()).toEqual([A1, L1, 'a025B1000000001AAA'].sort());
    expect(s.get(l2)?.deleted).toBe(true);
    expect(s.get(L1)?.cascadeOf).toBeUndefined();
    expect(s.undelete(A1)).toEqual([]);
  });
});

describe('purge and rows', () => {
  it('leaves nothing, not even in the recycle bin', () => {
    const s = createOrgStore(seed());
    const added = s.insert(account, fieldsOf({ Name: 'x' }));
    s.purge(A1);
    s.purge(added);
    expect(s.get(A1)).toBeUndefined();
    expect(s.get(added)).toBeUndefined();
    expect(ids(s.rowsOf(account, { deleted: true }))).toEqual([A2]);
  });

  it('returns live rows by default and deleted rows only when asked', () => {
    const s = createOrgStore(seed());
    s.delete(A1);
    expect(ids(s.rowsOf(account))).toEqual([A2]);
    expect(ids(s.rowsOf(account, { deleted: true }))).toEqual([A1, A2]);
  });

  it('finds rows whatever case the object name was written in', () => {
    const s = createOrgStore([seedRow({ ...account, name: 'account' }, A1, { Name: 'One' })]);
    s.insert({ ...account, name: 'ACCOUNT' }, fieldsOf({ Name: 'x' }));
    expect(s.rowsOf(account)).toHaveLength(2);
  });
});

describe('minting and insert', () => {
  it('gives one sequence per key prefix', () => {
    const s = createOrgStore();
    const a1 = s.insert(account, fieldsOf({}));
    const a2 = s.insert(account, fieldsOf({}));
    const l = s.insert(line, fieldsOf({}));
    expect(a1.slice(0, 15)).toBe('0015B0000000001');
    expect(a2.slice(0, 15)).toBe('0015B0000000002');
    expect(l.slice(0, 15)).toBe('a015B0000000001');
    expect(a1).toHaveLength(18);
  });

  it('is not reset by rollback, so no Id is reused', () => {
    const s = createOrgStore();
    const m = s.mark();
    const first = s.insert(account, fieldsOf({}));
    s.rollback(m);
    const second = s.insert(account, fieldsOf({}));
    expect(second).not.toBe(first);
    expect(s.get(first)).toBeUndefined();
  });

  it('never collides with a seed Id or the running user', () => {
    const taken = '0015B0000000001' + idSuffix('0015B0000000001'); // what the first mint would give
    const s = createOrgStore([seedRow(account, taken, {}), seedRow(account, RUNNING_USER_ID, {})]);
    const made = Array.from({ length: 3 }, () => s.mint('001'));
    expect(new Set([...made, taken, RUNNING_USER_ID]).size).toBe(5);
    expect(made[0]).not.toBe(taken);
    expect(RUNNING_USER_ID.slice(3, 6)).toBe('5B2');
  });

  it('keeps an Id that is given', () => {
    const s = createOrgStore();
    expect(s.insert(account, fieldsOf({ Name: 'x' }), { id: '0015B1000000042AAA' })).toBe('0015B1000000042AAA');
    expect(s.get('0015B1000000042AAA')).toBeDefined();
    expect(() => s.insert(account, fieldsOf({}), { id: '0015B1000000042AAA' })).toThrow();
  });
});

describe('interface', () => {
  it('offers the operations of the contract and nothing that reads or writes the records around them', () => {
    expect(Object.keys(createOrgStore()).sort()).toEqual(['copy', 'delete', 'describeDefault', 'empty', 'fillDefaults', 'filledOnCreate', 'get', 'holdsRows', 'insert', 'mark', 'mint', 'purge', 'rollback', 'rowsOf', 'runSize', 'snapshot', 'undelete', 'unlink', 'update']);
  });
});
