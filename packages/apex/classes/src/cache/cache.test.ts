import { describe, expect, it, vi } from 'vitest';
import type { CachePartition } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const partitions: CachePartition[] = [
  { namespace: 'local', name: 'Work', isDefault: true, orgCapacity: 1, sessionCapacity: 1 },
  { namespace: 'local', name: 'OrgOnly', isDefault: false, orgCapacity: 1, sessionCapacity: 0 },
];

const run = (source: string) => {
  const runtime = orgRuntime({ org: { cachePartitions: () => partitions } });
  runtime.loadClass(source, 'T.cls');
  return runtime.runTests('T').methods.map((m) => [m.name, m.outcome, m.message ?? m.notImplemented ?? null]);
};

describe('a partition with capacity', () => {
  it('stores, answers, removes and lists keys, through the partition and the statics', () => {
    expect(
      run(`@IsTest private class T { @IsTest static void a() {
        Cache.OrgPartition p = Cache.Org.getPartition('local.Work');
        p.put('k', 'v');
        System.assertEquals('v', p.get('k')); System.assert(p.contains('k')); System.assertEquals(new Set<String>{'k'}, p.getKeys());
        System.assertEquals('v', Cache.Org.get('local.Work.k')); System.assertEquals('v', Cache.Org.get('k'));
        System.assertEquals(new Map<String, Object>{'k' => 'v', 'x' => null}, p.get(new Set<String>{'k', 'x'}));
        System.assert(p.remove('k')); System.assert(!p.remove('k')); System.assert(!p.contains('k'));
              } }`),
    ).toEqual([['a', 'Pass', null]]);
  });

  it('drops a value once its time to live has passed (case cache/014)', () => {
    let now = 0;
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 400_000));
    try {
      expect(
        run(`@IsTest private class T { @IsTest static void a() {
          Cache.OrgPartition p = Cache.Org.getPartition('local.Work');
          p.put('k', 'v', 300);
          System.assert(!p.contains('k')); System.assertEquals(null, p.get('k')); System.assertEquals(0, p.getKeys().size());
        } }`),
      ).toEqual([['a', 'Pass', null]]);
    } finally {
      clock.mockRestore();
    }
  });

  it('stops with a Gap at a put that takes the partition over its capacity, and stores below it', () => {
    expect(
      run(`@IsTest private class T {
        static String random() {
          List<String> parts = new List<String>();
          for (Integer i = 0; i < 1500; i++) parts.add(EncodingUtil.base64Encode(Crypto.generateAesKey(256)) + EncodingUtil.base64Encode(Crypto.generateAesKey(256)));
          return String.join(parts, '');
        }
        @IsTest static void below() {
          for (Integer i = 0; i < 10; i++) Cache.Org.put('local.Work.k' + i, random());
          Cache.Org.put('local.Work.k0', random());
          Cache.Org.put('local.Work.repeats', 'x'.repeat(2000000));
          System.assert(Cache.Org.contains('local.Work.repeats'));
        }
        @IsTest static void over() { for (Integer i = 0; i < 12; i++) Cache.Org.put('local.Work.k' + i, random()); }
        @IsTest static void session() { for (Integer i = 0; i < 6; i++) Cache.Session.put('local.Work.k' + i, random()); }
      }`),
    ).toEqual([
      ['below', 'Pass', null],
      ['over', 'Fail', expect.stringContaining('over its capacity of 1 MB')],
      ['session', 'Fail', expect.stringContaining('over its capacity of 1 MB')],
    ]);
  });

  it('keeps the org and session caches apart, and the reference that was put (cache/010)', () => {
    expect(
      run(`@IsTest private class T { @IsTest static void a() {
        List<String> xs = new List<String>{'a'};
        Cache.Org.put('local.Work.xs', xs); xs.add('b');
        System.assertEquals(2, ((List<String>) Cache.Org.get('local.Work.xs')).size());
        System.assert(!Cache.Session.contains('local.Work.xs'));
      } }`),
    ).toEqual([['a', 'Pass', null]]);
  });

  it('behaves as no capacity for the cache type the partition gives none', () => {
    expect(
      run(`@IsTest private class T { @IsTest static void a() {
        Cache.SessionPartition s = Cache.Session.getPartition('local.OrgOnly');
        s.put('k', 'v'); System.assert(s.isAvailable()); System.assertEquals(null, s.get('k')); System.assert(s.getCapacity() == 0);
      } }`),
    ).toEqual([['a', 'Pass', null]]);
  });

  it('gives every test method what @TestSetup put, and nothing another method put (tests/Tst_Cache)', () => {
    expect(
      run(`@IsTest private class T {
        @TestSetup static void setup() { Cache.Org.put('local.Work.k', 'v'); }
        @IsTest static void a() { System.assertEquals('v', Cache.Org.get('local.Work.k')); Cache.Org.put('local.Work.k', 'w'); Cache.Org.put('local.Work.x', 'x'); }
        @IsTest static void b() { System.assertEquals('v', Cache.Org.get('local.Work.k')); System.assert(!Cache.Org.contains('local.Work.x')); }
      }`),
    ).toEqual([
      ['a', 'Pass', null],
      ['b', 'Pass', null],
    ]);
  });

  it('refuses a name no source file defines, as the org does', () => {
    expect(
      run(`@IsTest private class T { @IsTest static void a() {
        try { Cache.Org.getPartition('local.Nope'); System.assert(false); } catch (Cache.Org.OrgCacheException e) { System.assertEquals('Invalid partition - partition \\'local.Nope\\' does not exist.', e.getMessage()); }
      } }`),
    ).toEqual([['a', 'Pass', null]]);
  });
});
