// Platform Cache: what Cache.Org and Cache.Session ask of the org.

export { CACHE_KINDS, type CacheKind, INVALID_KEY, type Partition, cacheGet, cacheHas, cacheKeys, cachePut, cacheRemove, cacheUsed, checkKey, checkKeys, defaultPartition, findPartition, invalidParam, partitionName, resolveKey } from './partitions.ts';
export { type CacheHost, settleValues } from './carry.ts';
