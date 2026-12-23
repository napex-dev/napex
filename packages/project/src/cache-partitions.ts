// Platform Cache partitions of source: reading `*.cachePartition-meta.xml` into the partitions a run can ask for (docs/explanation/design/project.md).

import type { SourceTree } from '@napex/mirror';
import type { CachePartition } from '@napex/plugin-api';

/** The namespace the project's own partitions are addressed by (`local.Name`). */
export const LOCAL_CACHE_NAMESPACE = 'local';

const tag = (xml: string, name: string): string | undefined => new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(xml)?.[1]?.trim();

/** The partition a file of this name defines. A cache type the file does not list has no capacity. */
export function parseCachePartition(name: string, xml: string, namespace: string): CachePartition {
  const capacity = { Organization: 0, Session: 0 };
  for (const block of xml.matchAll(/<platformCachePartitionTypes>([\s\S]*?)<\/platformCachePartitionTypes>/g)) {
    const type = tag(block[1]!, 'cacheType') as keyof typeof capacity | undefined;
    if (type && type in capacity) capacity[type] = Number(tag(block[1]!, 'allocatedCapacity') ?? 0) || 0;
  }
  return { namespace, name, isDefault: tag(xml, 'isDefaultPartition') === 'true', orgCapacity: capacity.Organization, sessionCapacity: capacity.Session };
}

/** The partitions under a source folder; a package's folder names its namespace, the project's own is `local`. */
export function readCachePartitions(tree: SourceTree, namespace?: string | null): CachePartition[] {
  return tree.files('cachePartition').map((f) => parseCachePartition(f.name, f.text(), namespace || LOCAL_CACHE_NAMESPACE));
}
