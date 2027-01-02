// Lightning web components of source folders: the names a configurationEditor can refer to.

import type { SourceTree } from '@napex/schema';

export const readLightningComponents = (trees: readonly SourceTree[]): ReadonlySet<string> => new Set(trees.flatMap((tree) => tree.files('lightningComponent').map((file) => file.name.toLowerCase())));
