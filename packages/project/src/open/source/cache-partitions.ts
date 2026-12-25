// Platform Cache partitions of source: reading `*.cachePartition-meta.xml` into the partitions a run can ask for (docs/explanation/design/project.md).

import { childEntries, childFlag, type SourceTree, type XmlNode } from '@napex/schema';
import type { CachePartition } from '@napex/apex-model';

const LOCAL_CACHE_NAMESPACE = 'local';

function parseCachePartition(name: string, root: XmlNode, namespace: string): CachePartition {
  const capacity = { Organization: 0, Session: 0 };
  for (const block of childEntries(root, 'platformCachePartitionTypes')) {
    const type = block.cacheType as keyof typeof capacity | undefined;
    if (type && type in capacity) capacity[type] = Number(block.allocatedCapacity ?? 0) || 0;
  }
  return { namespace, name, isDefault: childFlag(root, 'isDefaultPartition'), orgCapacity: capacity.Organization, sessionCapacity: capacity.Session };
}

export function readCachePartitions(tree: SourceTree, namespace?: string | null): CachePartition[] {
  return tree.files('cachePartition').map((f) => parseCachePartition(f.name, f.xml(), namespace || LOCAL_CACHE_NAMESPACE));
}
