// Visualforce pages and components of source folders: the names `Page.<name>` can refer to, and the attributes `Component.c.<name>` takes.

import type { SourceTree } from '@napex/schema';
import type { VisualforceComponent } from '@napex/apex-classes';

export function readComponents(trees: readonly SourceTree[]): VisualforceComponent[] {
  return trees.flatMap((tree) =>
    tree.files('component').map((file) => ({
      name: file.name,
      attributes: [...file.text().matchAll(/<apex:attribute\b(?:[^>"']|"[^"]*"|'[^']*')*>/g)].flatMap(([tag]) => {
        const name = /\sname\s*=\s*["']([^"']+)["']/.exec(tag)?.[1];
        const type = /\stype\s*=\s*["']([^"']+)["']/.exec(tag)?.[1];
        return name && type ? [{ name, type }] : [];
      }),
    })),
  );
}

export function readPages(trees: readonly SourceTree[]): Set<string> {
  return new Set(trees.flatMap((tree) => tree.files('page').map((f) => f.name.toLowerCase())));
}
