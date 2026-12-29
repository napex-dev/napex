// Platform Cache: Cache.Org, Cache.Session, partitions, Visibility and cache exceptions (cases cache/*, docs/explanation/design/project.md).
import { ApexException, NotImplementedError, boolean, defineNativeClasses, double, string, type ApexObject, type NativeContext, type NativeInstanceMethod, type NativeMethod, type Value, stringIn } from '@napex/apex-model';
import { exceptionConstruction } from '../system/exceptions.ts';
import { CACHE_KINDS, INVALID_KEY, cacheGet, cacheHas, cacheKeys, cachePut, cacheRemove, cacheUsed, checkKey, checkKeys, defaultPartition, findPartition, invalidParam, partitionName, resolveKey, type CacheKind, type Partition } from '@napex/org/records';
import { cacheHost } from '../apex-host/index.ts';

const stateOf = (self: Value): Partition => (self as { v: ApexObject }).v.native as Partition;
function setItems(ctx: NativeContext, set: Value): string[] {
  const list = ctx.construct({ name: 'List', args: [{ name: 'String', args: [] }] }, []);
  ctx.call(list, 'addAll', [set]);
  const size = ctx.call(list, 'size', []);
  const out: string[] = [];
  for (let i = 0; i < (size?.t === 'Integer' ? size.v : 0); i++) out.push(stringIn(ctx.call(list, 'get', [{ t: 'Integer', v: i }])) ?? '');
  return out;
}

const mapOf = (ctx: NativeContext, valueType: string, entries: [string, Value][]): Value => {
  const map = ctx.construct({ name: 'Map', args: [{ name: 'String', args: [] }, { name: valueType, args: [] }] }, []);
  for (const [k, v] of entries) ctx.call(map, 'put', [string(k), v]);
  return map;
};

const bulk = (ctx: NativeContext, kind: CacheKind, op: string, keys: Value | undefined): string[] => {
  if (!keys) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  return checkKeys(kind, op, setItems(ctx, keys));
};

const put = (ctx: NativeContext, self: Value, [key, value, ttl]: Value[]): void => cachePut(cacheHost(ctx), stateOf(self), stringIn(key), value, ttl?.t === 'Integer' ? ttl.v : undefined);

const NO_BUILDER = (ctx: NativeContext): never => {
  throw new NotImplementedError('Cache.CacheBuilder and the Type overloads of Cache.Org and Cache.Session', ctx.loc);
};

function partitionMethods(): Record<string, NativeInstanceMethod | NativeInstanceMethod[]> {
  return {
    getName: { params: [], returns: 'String', impl: (_, self) => string(partitionName(stateOf(self))) },
    isAvailable: { params: [], returns: 'Boolean', impl: () => boolean(true) },
    getCapacity: { params: [], returns: 'Double', impl: (ctx, self) => double(cacheUsed(cacheHost(ctx), stateOf(self))) },
    contains: [
      { params: ['String'], returns: 'Boolean', impl: (ctx, self, [k]) => { const p = stateOf(self); return boolean(cacheHas(cacheHost(ctx), p, checkKey(p.kind, stringIn(k)))); } },
      {
        params: ['Set<String>'],
        returns: 'Map<String,Boolean>',
        impl: (ctx, self, [ks]) => {
          const p = stateOf(self);
          return mapOf(ctx, 'Boolean', bulk(ctx, p.kind, 'contains', ks).map((k) => [k, boolean(cacheHas(cacheHost(ctx), p, k))]));
        },
      },
    ],
    get: [
      { params: ['String'], returns: 'Object', impl: (ctx, self, [k]) => { const p = stateOf(self); return cacheGet(cacheHost(ctx), p, checkKey(p.kind, stringIn(k))); } },
      {
        params: ['Set<String>'],
        returns: 'Map<String,Object>',
        impl: (ctx, self, [ks]) => {
          const p = stateOf(self);
          return mapOf(ctx, 'Object', bulk(ctx, p.kind, 'get', ks).map((k) => [k, cacheGet(cacheHost(ctx), p, k)]));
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
          return boolean(cacheRemove(cacheHost(ctx), p, checkKey(p.kind, stringIn(k))));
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
        for (const k of cacheKeys(cacheHost(ctx), p)) ctx.call(set, 'add', [string(k)]);
        return set;
      },
    },
  };
}

const nameStatics = (): Record<string, NativeMethod> => ({
  createFullyQualifiedKey: {
    params: ['String', 'String', 'String'],
    returns: 'String',
    impl: (_, [ns, part, key]) => {
      namePart(ns, 'Namespace cannot be null or empty');
      namePart(part, 'Partition name cannot be null or empty and must be alphanumeric');
      checkKeyName(stringIn(key));
      return string(`${stringIn(ns)}.${stringIn(part)}.${stringIn(key)}`);
    },
  },
  createFullyQualifiedPartition: {
    params: ['String', 'String'],
    returns: 'String',
    impl: (_, [ns, part]) => {
      namePart(ns, 'Namespace cannot be null or empty');
      namePart(part, 'Partition name cannot be null or empty and must be alphanumeric');
      return string(`${stringIn(ns)}.${stringIn(part)}`);
    },
  },
});
const namePart = (v: Value | undefined, message: string): void => {
  if (stringIn(v) === null || stringIn(v) === '') invalidParam(message);
};
const checkKeyName = (key: string | null): void => {
  if (key === null || key === '') invalidParam(INVALID_KEY);
};

const partitionValue = (ctx: NativeContext, p: Partition): Value => ctx.newObject({ name: CACHE_KINDS[p.kind].partitionType, args: [] }, p);

function shortcuts(kind: CacheKind): Record<string, NativeMethod | NativeMethod[]> {
  const on = (ctx: NativeContext, key: Value | undefined, run: (self: Value, key: string) => Value | void): Value | void => {
    const { partition, key: bare } = resolveKey(cacheHost(ctx), kind, stringIn(key));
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
    getPartition: { params: ['String'], returns: CACHE_KINDS[kind].partitionType, impl: (ctx, [n]) => partitionValue(ctx, findPartition(cacheHost(ctx), kind, stringIn(n))) },
    put: keyed('put', [['String', 'Object'], ['String', 'Object', 'Integer'], ['String', 'Object', 'Cache.Visibility'], ['String', 'Object', 'Integer', 'Cache.Visibility', 'Boolean']], 'void'),
    contains: [
      ...keyed('contains', [['String']], 'Boolean'),
      { params: ['Set<String>'], returns: 'Map<String,Boolean>', impl: (ctx, [keys]) => NO_SET(ctx, kind, 'contains', keys) },
      ...removedList(kind, 'contains', 'List<Boolean>'),
    ],
    get: [
      ...keyed('get', [['String']], 'Object'),
      { params: ['Set<String>'], returns: 'Map<String,Object>', impl: (ctx, [keys]) => NO_SET(ctx, kind, 'get', keys) },
      ...removedList(kind, 'get', 'List<Object>'),
      { params: ['Type', 'String'], returns: 'Object', impl: (ctx) => NO_BUILDER(ctx) },
    ],
    remove: [...keyed('remove', [['String']], 'Boolean'), ...removedList(kind, 'remove', 'List<Boolean>'), { params: ['Type', 'String'], returns: 'Boolean', impl: (ctx) => NO_BUILDER(ctx) }],
  };
}

const removedList = (kind: CacheKind, op: string, returns: string): NativeMethod[] =>
  kind === 'org'
    ? [{ params: ['List<String>'], returns, removed: 54, impl: (ctx) => { throw new NotImplementedError(`${CACHE_KINDS[kind].label}.${op} of a List of keys`, ctx.loc); } }]
    : [];

function NO_SET(ctx: NativeContext, kind: CacheKind, op: string, keys: Value | undefined): Value {
  if (!keys) bulk(ctx, kind, op, keys);
  throw new NotImplementedError(`${CACHE_KINDS[kind].label}.${op} of a Set of qualified keys`, ctx.loc);
}

export const cacheClasses = defineNativeClasses({
  name: 'apex-classes/cache',
  register(r) {
    r.defineClass('Cache.Visibility', { namespace: 'System', enumValues: ['ALL', 'NAMESPACE'] });
    r.defineClass('Cache.Partition', { namespace: 'System', statics: nameStatics(), instance: partitionMethods() });
    for (const kind of ['org', 'session'] as const) {
      r.defineClass(CACHE_KINDS[kind].partitionType, { namespace: 'System', superclass: 'Cache.Partition', statics: nameStatics(), exactConstructors: true, constructors: [] });
    }
    r.defineClass('Cache.Org', { namespace: 'System', statics: shortcuts('org') });
    r.defineClass('Cache.Session', {
      namespace: 'System',
      statics: { ...shortcuts('session'), isAvailable: { params: [], returns: 'Boolean', impl: (ctx) => (defaultPartition(cacheHost(ctx), 'session'), boolean(true)) } },
    });
    for (const name of ['cache.InvalidParamException', 'cache.ItemSizeLimitExceededException', 'cache.BulkApiKeysLimitExceededException']) {
      r.defineClass(name, { namespace: 'System', ...exceptionConstruction() });
    }
    for (const name of ['cache.Org.OrgCacheException', 'cache.Session.SessionCacheException', 'cache.Session.SessionCacheNoSessionException']) {
      r.defineClass(name, { namespace: 'System', ...exceptionConstruction({ takesNullLiteral: true }) });
    }
  },
});
