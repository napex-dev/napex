// Platform Cache as the org holds it: its partitions, what a key and a time to live may be, and the values of a run (cases cache/*, docs/explanation/design/project.md).

import { ApexException, NotImplementedError, nowMs, type CachePartition, type Value } from '@napex/apex-model';
import { refuseOverCapacity } from './capacity.ts';
import { revived, type CacheHost } from './carry.ts';

const MIN_TTL = 300;
const MAX_KEY_LENGTH = 50;
const BULK_LIMIT = 10;
const NO_DEFAULT = 'A default partition was not found.  To cache without partition reference, designate a partition as default.';

export type CacheKind = 'org' | 'session';

export const CACHE_KINDS: Record<CacheKind, { label: string; partitionType: string; exception: string; maxTtl: number; ttlName: string; invalidPartition: string }> = {
  org: { label: 'Cache.Org', partitionType: 'Cache.OrgPartition', exception: 'cache.Org.OrgCacheException', maxTtl: 172800, ttlName: 'Organization', invalidPartition: 'Invalid partition - partition' },
  session: { label: 'Cache.Session', partitionType: 'Cache.SessionPartition', exception: 'cache.Session.SessionCacheException', maxTtl: 28800, ttlName: 'Session', invalidPartition: 'Invalid partition: partition' },
};

export interface Partition {
  kind: CacheKind;
  def: CachePartition;
}

export const partitionName = ({ def }: Partition): string => `${def.namespace}.${def.name}`;
const capacityOf = (p: Partition): number => (p.kind === 'org' ? p.def.orgCapacity : p.def.sessionCapacity);
const partitionId = (p: Partition): string => `${p.kind}|${partitionName(p)}`.toLowerCase();

const valuesOf = (host: CacheHost, p: Partition): Map<string, Value> => {
  const id = partitionId(p);
  const store = host.run.cache.values;
  if (!store.has(id)) store.set(id, new Map());
  const held = store.get(id)!;
  const expiries = host.run.cache.expiries;
  for (const key of held.keys()) if ((expiries.get(`${id}|${key}`) ?? Infinity) <= nowMs()) held.delete(key);
  return held;
};

const fail = (type: string, message: string): never => {
  throw new ApexException(type, message);
};
export const invalidParam = (message: string): never => fail('cache.InvalidParamException', message);
export const INVALID_KEY = 'Invalid Key, Key cannot be null or empty and must be alphanumeric';

const alphanumeric = (s: string): boolean => /^[\p{L}\p{N}]+$/u.test(s);

export function checkKey(kind: CacheKind, key: string | null, quoted = key): string {
  if (key === null || key === '' || (quoted === key && !alphanumeric(key))) return invalidParam(INVALID_KEY);
  const refuse = (why: string) => invalidParam(`Failed ${CACHE_KINDS[kind].label} operation for key '${quoted}': Invalid key: ${why}`);
  if (key.length > MAX_KEY_LENGTH) refuse(`max key length is ${MAX_KEY_LENGTH}`);
  if (!/^[A-Za-z0-9]+$/.test(key)) refuse('key must be alphanumeric.');
  return key;
}

function checkTtl(kind: CacheKind, key: string, ttl: number | undefined): void {
  if (ttl === undefined || ttl <= 0) return;
  const { label, ttlName, maxTtl } = CACHE_KINDS[kind];
  const refuse = (why: string) => fail(CACHE_KINDS.org.exception, `Failed ${label}.put() for key '${key}': ${ttlName} Cache TTL, ${ttl}, ${why}`);
  if (ttl < MIN_TTL) refuse(`below minimum allowed: ${MIN_TTL} secs`);
  if (ttl > maxTtl) refuse(`above maximum allowed: ${maxTtl} secs`);
}

export function checkKeys(kind: CacheKind, op: string, keys: readonly string[]): string[] {
  if (keys.length > BULK_LIMIT) fail('cache.BulkApiKeysLimitExceededException', `Failed ${CACHE_KINDS[kind].label} ${op} : the input keys size cannot be greater than ${BULK_LIMIT}`);
  return keys.map((k) => checkKey(kind, k));
}

export function findPartition(host: CacheHost, kind: CacheKind, name: string | null): Partition {
  const k = CACHE_KINDS[kind];
  if (name === null || name === '') return invalidParam('Partition name cannot be null or empty and must be alphanumeric');
  const parts = name.split('.');
  const [ns, local] = parts.length === 1 ? ['local', parts[0]!] : [parts[0]!, parts[1]!];
  if (!alphanumeric(local)) return fail(k.exception, `Invalid partition: partition name must be alphanumeric.`);
  const found = host.partitions().find((d) => d.namespace.toLowerCase() === ns.toLowerCase() && d.name.toLowerCase() === local.toLowerCase());
  if (!found) return fail(k.exception, `${k.invalidPartition} '${ns}.${local}' does not exist.`);
  return { kind, def: found };
}

export function defaultPartition(host: CacheHost, kind: CacheKind): Partition {
  const def = host.partitions().find((d) => d.isDefault);
  if (!def) return fail(CACHE_KINDS[kind].exception, NO_DEFAULT);
  return { kind, def };
}

export function resolveKey(host: CacheHost, kind: CacheKind, key: string | null): { partition: Partition; key: string } {
  if (key === null || key === '') return invalidParam(INVALID_KEY);
  const parts = key.split('.');
  if (parts.length === 1) return { partition: defaultPartition(host, kind), key };
  if (parts.length === 2) return invalidParam('Invalid Key, Key is not properly qualified with partition and namespace. Valid key format is <namespace>.<partition>.<key>');
  const rest = parts.slice(2).join('.');
  if (rest === '') throw new NotImplementedError('a Platform Cache key that ends in a dot', host.loc);
  const partition = findPartition(host, kind, `${parts[0]}.${parts[1]}`);
  return { partition, key: checkKey(kind, rest, key) };
}

export function cacheHas(host: CacheHost, p: Partition, key: string): boolean {
  return capacityOf(p) > 0 && valuesOf(host, p).has(key);
}

export function cacheGet(host: CacheHost, p: Partition, key: string): Value {
  const v = capacityOf(p) > 0 ? revived(host, valuesOf(host, p), key) : undefined;
  return v === undefined ? null : v;
}

export const cacheRemove = (host: CacheHost, p: Partition, key: string): boolean => capacityOf(p) > 0 && valuesOf(host, p).delete(key);

export const cacheKeys = (host: CacheHost, p: Partition): string[] => (capacityOf(p) > 0 ? [...valuesOf(host, p).keys()] : []);

export function cacheUsed(host: CacheHost, p: Partition): number {
  if (capacityOf(p) > 0 && valuesOf(host, p).size > 0) throw new NotImplementedError('getCapacity() of a Platform Cache partition holding values', host.loc);
  return 0;
}

export function cachePut(host: CacheHost, p: Partition, key: string | null, value: Value | undefined, ttl: number | undefined): void {
  const checked = checkKey(p.kind, key);
  if (value === null || value === undefined) invalidParam('Value cannot be null');
  checkTtl(p.kind, checked, ttl);
  if (capacityOf(p) <= 0) return;
  const held = valuesOf(host, p);
  refuseOverCapacity(host.loc, p.kind, partitionName(p), capacityOf(p), held, checked, value!);
  held.set(checked, value!);
  const expiry = `${partitionId(p)}|${checked}`;
  if (ttl && ttl > 0) host.run.cache.expiries.set(expiry, nowMs() + ttl * 1000);
  else host.run.cache.expiries.delete(expiry);
}
