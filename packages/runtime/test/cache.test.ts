import { describe, expect, it } from 'vitest';
import type { CachePartition } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// A partition with capacity, from a source file's definition; the recordings are cases cache/010-013 and tests/Tst_Cache (the platform-cache variant org).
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
