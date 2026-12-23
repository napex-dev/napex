// Platform Cache: Cache.Org, Cache.Session, their partitions, Cache.Visibility and the cache exceptions (cases cache/*, issue #184, docs/explanation/design/project.md).
// A partition exists when the project's source defines it (`*.cachePartition-meta.xml`). A cache type stores only when the partition allocates it capacity;
// a type with none accepts every call, stores nothing and answers null, false and an empty key set, as the 0 MB org recorded (cache/001, 002).
// Recorded (cases cache/001-013, the 0 MB org and the platform-cache variant): the argument checks and their messages, the unknown-partition and no-default-partition
// errors, the names; in a storing partition a put keeps the reference it was given and get returns that same reference (no copy), overwriting replaces, there is no
// item size limit in a 300 KB string, an anonymous run starts empty, a test method sees what its class's @TestSetup put and nothing another method put (tests/Tst_Cache),
// and `isAvailable` is true for a session in a test. Judgment (docs/explanation/design/principles.md): nothing is evicted or expires. `getCapacity` is 0.0 for a partition holding nothing; the
// recording of a partition holding values (a percentage that does not follow the bytes put, cache/013) is a Gap.

import {
  ApexException,
  NotImplementedError,
  boolean,
  definePlugin,
  double,
  string,
  type ApexObject,
  type CachePartition,
  type NativeContext,
  type NativeInstanceMethod,
  type NativeMethod,
  type Value,
} from '@napex/plugin-api';
import { carriedCache, checkCache, revived, type CacheStore } from './cache-carry.ts';

type Kind = 'org' | 'session';

/** What one cache type says in its messages and limits. */
const KINDS: Record<Kind, { label: string; partitionType: string; exception: string; maxTtl: number; ttlName: string; invalidPartition: string }> = {
  org: { label: 'Cache.Org', partitionType: 'Cache.OrgPartition', exception: 'cache.Org.OrgCacheException', maxTtl: 172800, ttlName: 'Organization', invalidPartition: 'Invalid partition - partition' },
  session: { label: 'Cache.Session', partitionType: 'Cache.SessionPartition', exception: 'cache.Session.SessionCacheException', maxTtl: 28800, ttlName: 'Session', invalidPartition: 'Invalid partition: partition' },
};
const MIN_TTL = 300;
const MAX_KEY_LENGTH = 50;
const BULK_LIMIT = 10;
const INVALID_KEY = 'Invalid Key, Key cannot be null or empty and must be alphanumeric';
const NO_DEFAULT = 'A default partition was not found.  To cache without partition reference, designate a partition as default.';

interface PartitionState {
  kind: Kind;
  def: CachePartition;
}

const STORE = { name: 'PlatformCache' };
/** A test method starts with the values its class's @TestSetup put (tests/Tst_Cache), each its own copy. A live org's transaction rebinds them as it reads them (cache-carry.ts). */
const storeOf = (ctx: NativeContext): CacheStore =>
  ctx.runState<CacheStore>(
    STORE,
    () => new Map(),
    (s) => (ctx.runningLive?.() ? carriedCache(s) : new Map([...s].map(([id, values]) => [id, new Map([...values].map(([k, v]) => [k, ctx.copy(v)]))]))),
  );

/** Ends a live org's transaction for Platform Cache: see `checkCache`. */
export const settleCache = (ctx: NativeContext): string[] => checkCache(ctx, storeOf(ctx));

const fullName = (def: CachePartition): string => `${def.namespace}.${def.name}`;
const capacityOf = (p: PartitionState): number => (p.kind === 'org' ? p.def.orgCapacity : p.def.sessionCapacity);
const valuesOf = (ctx: NativeContext, p: PartitionState): Map<string, Value> => {
  const id = `${p.kind}|${fullName(p.def)}`.toLowerCase();
  const store = storeOf(ctx);
  if (!store.has(id)) store.set(id, new Map());
  return store.get(id)!;
};

const fail = (type: string, message: string): never => {
  throw new ApexException(type, message);
};
const invalidParam = (message: string): never => fail('cache.InvalidParamException', message);

const text = (v: Value | undefined): string | null => (v?.t === 'String' ? v.v : null);
const stateOf = (self: Value): PartitionState => (self as { v: ApexObject }).v.native as PartitionState;
const alphanumeric = (s: string): boolean => /^[\p{L}\p{N}]+$/u.test(s);

/** A key as a partition accepts it. */
function checkKey(kind: Kind, key: string | null, quoted = key): string {
  // A key qualified in a static (`quoted` is the whole key) skips the first, Apex-side check (cache/004).
  if (key === null || key === '' || (quoted === key && !alphanumeric(key))) return invalidParam(INVALID_KEY);
  const refuse = (why: string) => invalidParam(`Failed ${KINDS[kind].label} operation for key '${quoted}': Invalid key: ${why}`);
  if (key.length > MAX_KEY_LENGTH) refuse(`max key length is ${MAX_KEY_LENGTH}`);
  if (!/^[A-Za-z0-9]+$/.test(key)) refuse('key must be alphanumeric.');
  return key;
}

function checkTtl(kind: Kind, key: string, ttl: Value | undefined): void {
  if (!ttl || ttl.t !== 'Integer' || ttl.v <= 0) return; // null, 0 and a negative number are accepted (cache/006)
  const { label, ttlName, maxTtl } = KINDS[kind];
  // The Session cache raises the Organization cache's exception for a time to live (cache/007).
  const refuse = (why: string) => fail(KINDS.org.exception, `Failed ${label}.put() for key '${key}': ${ttlName} Cache TTL, ${ttl.v}, ${why}`);
  if (ttl.v < MIN_TTL) refuse(`below minimum allowed: ${MIN_TTL} secs`);
  if (ttl.v > maxTtl) refuse(`above maximum allowed: ${maxTtl} secs`);
}

function checkBulk(kind: Kind, op: string, keys: Value | undefined, ctx: NativeContext): string[] {
  if (!keys) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  const out = setItems(ctx, keys);
  if (out.length > BULK_LIMIT) fail('cache.BulkApiKeysLimitExceededException', `Failed ${KINDS[kind].label} ${op} : the input keys size cannot be greater than ${BULK_LIMIT}`);
  return out.map((k) => checkKey(kind, k));
}

function setItems(ctx: NativeContext, set: Value): string[] {
  const list = ctx.construct({ name: 'List', args: [{ name: 'String', args: [] }] }, []);
  ctx.call(list, 'addAll', [set]);
  const size = ctx.call(list, 'size', []);
  const out: string[] = [];
  for (let i = 0; i < (size?.t === 'Integer' ? size.v : 0); i++) out.push(text(ctx.call(list, 'get', [{ t: 'Integer', v: i }])) ?? '');
  return out;
}

const mapOf = (ctx: NativeContext, valueType: string, entries: [string, Value][]): Value => {
  const map = ctx.construct({ name: 'Map', args: [{ name: 'String', args: [] }, { name: valueType, args: [] }] }, []);
  for (const [k, v] of entries) ctx.call(map, 'put', [string(k), v]);
  return map;
};

const read = (ctx: NativeContext, p: PartitionState, key: string): Value => {
  const v = capacityOf(p) > 0 ? revived(ctx, valuesOf(ctx, p), key) : undefined;
  return v === undefined ? null : v;
};

function put(ctx: NativeContext, self: Value, args: Value[]): void {
  const p = stateOf(self);
  const key = checkKey(p.kind, text(args[0]));
  if (args[1] === null || args[1] === undefined) invalidParam('Value cannot be null');
  checkTtl(p.kind, key, args[2]?.t === 'Integer' ? args[2] : undefined);
  if (capacityOf(p) <= 0) return;
  valuesOf(ctx, p).set(key, args[1]!); // the reference itself, as the org's transaction keeps it (cache/010)
}

const NO_BUILDER = (ctx: NativeContext): never => {
  throw new NotImplementedError('Cache.CacheBuilder and the Type overloads of Cache.Org and Cache.Session', ctx.loc);
};

/** The instance methods of a partition, as `Cache.Partition` has them. */
function partitionMethods(): Record<string, NativeInstanceMethod | NativeInstanceMethod[]> {
  return {
    getName: { params: [], returns: 'String', impl: (_, self) => string(fullName(stateOf(self).def)) },
    isAvailable: { params: [], returns: 'Boolean', impl: () => boolean(true) },
    // A Double: 0.0 for a part with no capacity (cache/008) and for one holding nothing (cache/010, 013). With values in it the org answers a figure that does not follow the bytes put (cache/013): a Gap.
    getCapacity: {
      params: [],
      returns: 'Double',
      impl: (ctx, self) => {
        const p = stateOf(self);
        if (capacityOf(p) > 0 && valuesOf(ctx, p).size > 0) throw new NotImplementedError('getCapacity() of a Platform Cache partition holding values', ctx.loc);
        return double(0);
      },
    },
    contains: [
      { params: ['String'], returns: 'Boolean', impl: (ctx, self, [k]) => { const p = stateOf(self); const key = checkKey(p.kind, text(k)); return boolean(capacityOf(p) > 0 && valuesOf(ctx, p).has(key)); } },
      {
        params: ['Set<String>'],
        returns: 'Map<String,Boolean>',
        impl: (ctx, self, [ks]) => {
          const p = stateOf(self);
          const keys = checkBulk(p.kind, 'contains', ks, ctx);
          return mapOf(ctx, 'Boolean', keys.map((k) => [k, boolean(capacityOf(p) > 0 && valuesOf(ctx, p).has(k))]));
        },
      },
    ],
    get: [
      { params: ['String'], returns: 'Object', impl: (ctx, self, [k]) => { const p = stateOf(self); return read(ctx, p, checkKey(p.kind, text(k))); } },
      {
        params: ['Set<String>'],
        returns: 'Map<String,Object>',
        impl: (ctx, self, [ks]) => {
          const p = stateOf(self);
          return mapOf(ctx, 'Object', checkBulk(p.kind, 'get', ks, ctx).map((k) => [k, read(ctx, p, k)]));
        },
      },
      { params: ['Type', 'String'], returns: 'Object', impl: (ctx) => NO_BUILDER(ctx) },
    ],
    put: [
      { params: ['String', 'Object'], returns: 'void', impl: (ctx, self, a) => put(ctx, self, a) },
      { params: ['String', 'Object', 'Integer'], returns: 'void', impl: (ctx, self, a) => put(ctx, self, a) },
      { params: ['String', 'Object', 'Cache.Visibility'], returns: 'void', impl: (ctx, self, a) => put(ctx, self, a) },
      { params: ['String', 'Object', 'Integer', 'Cache.Visibility', 'Boolean'], returns: 'void', impl: (ctx, self, a) => put(ctx, self, a) },
    ],
    remove: [
      {
        params: ['String'],
        returns: 'Boolean',
        impl: (ctx, self, [k]) => {
          const p = stateOf(self);
          const key = checkKey(p.kind, text(k));
          return boolean(capacityOf(p) > 0 && valuesOf(ctx, p).delete(key));
        },
      },
      { params: ['Type', 'String'], returns: 'Boolean', impl: (ctx) => NO_BUILDER(ctx) },
    ],
    getKeys: {
      params: [],
      returns: 'Set<String>',
      impl: (ctx, self) => {
        const p = stateOf(self);
        const set = ctx.construct({ name: 'Set', args: [{ name: 'String', args: [] }] }, []);
        if (capacityOf(p) > 0) for (const k of valuesOf(ctx, p).keys()) ctx.call(set, 'add', [string(k)]);
        return set;
      },
    },
  };
}

/** The qualified names, which the org has as static methods of every partition class. */
const nameStatics = (): Record<string, NativeMethod> => ({
  createFullyQualifiedKey: {
    params: ['String', 'String', 'String'],
    returns: 'String',
    impl: (_, [ns, part, key]) => {
      namePart(ns, 'Namespace cannot be null or empty');
      namePart(part, 'Partition name cannot be null or empty and must be alphanumeric');
      checkKeyName(text(key));
      return string(`${text(ns)}.${text(part)}.${text(key)}`);
    },
  },
  createFullyQualifiedPartition: {
    params: ['String', 'String'],
    returns: 'String',
    impl: (_, [ns, part]) => {
      namePart(ns, 'Namespace cannot be null or empty');
      namePart(part, 'Partition name cannot be null or empty and must be alphanumeric');
      return string(`${text(ns)}.${text(part)}`);
    },
  },
});
const namePart = (v: Value | undefined, message: string): void => {
  if (text(v) === null || text(v) === '') invalidParam(message);
};
const checkKeyName = (key: string | null): void => {
  if (key === null || key === '') invalidParam(INVALID_KEY);
};

/** `getPartition(name)`: the partition of a name, `local.Name` or a bare `Name` of the project's own. */
function findPartition(ctx: NativeContext, kind: Kind, name: string | null): PartitionState {
  const k = KINDS[kind];
  if (name === null || name === '') return invalidParam('Partition name cannot be null or empty and must be alphanumeric');
  const parts = name.split('.');
  const [ns, local] = parts.length === 1 ? ['local', parts[0]!] : [parts[0]!, parts[1]!];
  if (!alphanumeric(local)) return fail(k.exception, `Invalid partition: partition name must be alphanumeric.`);
  const found = ctx.cachePartitions().find((d) => d.namespace.toLowerCase() === ns.toLowerCase() && d.name.toLowerCase() === local.toLowerCase());
  if (!found) return fail(k.exception, `${k.invalidPartition} '${ns}.${local}' does not exist.`);
  return { kind, def: found };
}

const partitionValue = (ctx: NativeContext, p: PartitionState): Value => ctx.newObject({ name: KINDS[p.kind].partitionType, args: [] }, p);

function defaultPartition(ctx: NativeContext, kind: Kind): PartitionState {
  const def = ctx.cachePartitions().find((d) => d.isDefault);
  if (!def) return fail(KINDS[kind].exception, NO_DEFAULT);
  return { kind, def };
}

/** The partition and the key a `Cache.Org`/`Cache.Session` static takes its key for: `local.Partition.key`, or a bare key of the default partition. */
function resolve(ctx: NativeContext, kind: Kind, key: string | null): { partition: PartitionState; key: string } {
  if (key === null || key === '') return invalidParam(INVALID_KEY);
  const parts = key.split('.');
  if (parts.length === 1) return { partition: defaultPartition(ctx, kind), key };
  if (parts.length === 2) return invalidParam('Invalid Key, Key is not properly qualified with partition and namespace. Valid key format is <namespace>.<partition>.<key>');
  const rest = parts.slice(2).join('.');
  if (rest === '') throw new NotImplementedError('a Platform Cache key that ends in a dot', ctx.loc);
  const partition = findPartition(ctx, kind, `${parts[0]}.${parts[1]}`);
  return { partition, key: checkKey(kind, rest, key) };
}

/** `Cache.Org` / `Cache.Session` statics: every call is the partition's call on the resolved partition. */
function shortcuts(kind: Kind): Record<string, NativeMethod | NativeMethod[]> {
  const on = (ctx: NativeContext, key: Value | undefined, run: (self: Value, key: string) => Value | void): Value | void => {
    const { partition, key: bare } = resolve(ctx, kind, text(key));
    return run(partitionValue(ctx, partition), bare);
  };
  const methods = partitionMethods();
  const call = (ctx: NativeContext, self: Value, name: string, args: Value[]): Value | void => {
    const list = methods[name];
    const m = (Array.isArray(list) ? list : [list!]).find((x) => x.params.length === args.length && (args.length !== 1 || x.params[0] === 'String'));
    return m!.impl(ctx, self, args);
  };
  const keyed = (name: string, params: string[][], returns: string): NativeMethod[] =>
    params.map((ps) => ({ params: ps, returns, impl: (ctx, args) => on(ctx, args[0], (self, bare) => call(ctx, self, name, [string(bare), ...args.slice(1)])) }));
  return {
    getPartition: { params: ['String'], returns: KINDS[kind].partitionType, impl: (ctx, [n]) => partitionValue(ctx, findPartition(ctx, kind, text(n))) },
    put: keyed('put', [['String', 'Object'], ['String', 'Object', 'Integer'], ['String', 'Object', 'Cache.Visibility'], ['String', 'Object', 'Integer', 'Cache.Visibility', 'Boolean']], 'void'),
    contains: [
      ...keyed('contains', [['String']], 'Boolean'),
      { params: ['Set<String>'], returns: 'Map<String,Boolean>', impl: (ctx) => NO_SET(ctx, kind, 'contains') },
    ],
    get: [
      ...keyed('get', [['String']], 'Object'),
      { params: ['Set<String>'], returns: 'Map<String,Object>', impl: (ctx) => NO_SET(ctx, kind, 'get') },
      { params: ['Type', 'String'], returns: 'Object', impl: (ctx) => NO_BUILDER(ctx) },
    ],
    remove: [...keyed('remove', [['String']], 'Boolean'), { params: ['Type', 'String'], returns: 'Boolean', impl: (ctx) => NO_BUILDER(ctx) }],
  };
}

/** A set of qualified keys on the statics: the keys may name different partitions, which no recording shows. */
function NO_SET(ctx: NativeContext, kind: Kind, op: string): Value {
  throw new NotImplementedError(`${KINDS[kind].label}.${op} of a Set of qualified keys`, ctx.loc);
}

export const cachePlugin = definePlugin({
  name: 'stdlib/cache',
  register(r) {
    r.defineClass('Cache.Visibility', { namespace: 'System', enumValues: ['ALL', 'NAMESPACE'] });
    r.defineClass('Cache.Partition', { namespace: 'System', statics: nameStatics(), instance: partitionMethods() });
    for (const kind of ['org', 'session'] as const) {
      r.defineClass(KINDS[kind].partitionType, { namespace: 'System', superclass: 'Cache.Partition', statics: nameStatics(), exactConstructors: true, constructors: [] });
    }
    r.defineClass('Cache.Org', { namespace: 'System', statics: shortcuts('org') });
    r.defineClass('Cache.Session', {
      namespace: 'System',
      statics: { ...shortcuts('session'), isAvailable: { params: [], returns: 'Boolean', impl: (ctx) => (defaultPartition(ctx, 'session'), boolean(true)) } },
    });
    for (const name of ['cache.InvalidParamException', 'cache.ItemSizeLimitExceededException', 'cache.BulkApiKeysLimitExceededException', 'cache.Org.OrgCacheException', 'cache.Session.SessionCacheException', 'cache.Session.SessionCacheNoSessionException']) {
      r.defineClass(name, { namespace: 'System', superclass: 'Exception' });
    }
  },
});
