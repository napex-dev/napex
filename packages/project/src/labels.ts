// Custom labels: reading `*.labels-meta.xml` from source folders (docs/explanation/design/project.md keeps the mirror out of it).

import { PLATFORM_LABELS } from './platform-labels.ts';
import type { SourceFolder } from '@napex/mirror';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function unescapeXml(s: string): string {
  return s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (_, hex, dec, name) =>
    name ? ENTITIES[name.toLowerCase()]! : String.fromCodePoint(hex ? parseInt(hex, 16) : parseInt(dec, 10)),
  );
}

/** The labels of one CustomLabels file's XML: lowercase name to value. */
export function parseLabels(xml: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const block of xml.matchAll(/<labels>([\s\S]*?)<\/labels>/g)) {
    const name = /<fullName>([\s\S]*?)<\/fullName>/.exec(block[1]!)?.[1];
    const value = /<value>([\s\S]*?)<\/value>/.exec(block[1]!)?.[1];
    // CDATA is literal; anything else is escaped XML text.
    const text = (value ?? '').replace(/^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/, (_, c) => c.replace(/&/g, '&amp;'));
    if (name) out.set(unescapeXml(name.trim()).toLowerCase(), unescapeXml(text));
  }
  return out;
}

/**
 * The labels of the folders' `*.labels-meta.xml` (and `.labels`, the Metadata API's layout, which older package repos still use), after the
 * platform's own (`site.login`). A package's folder names its namespace, so its labels are keyed `<namespace>.<name>`.
 */
export function readLabels(sources: readonly SourceFolder[]): Map<string, string> {
  const out = new Map<string, string>(PLATFORM_LABELS);
  for (const { tree, namespace } of sources) {
    const prefix = namespace ? `${namespace.toLowerCase()}.` : '';
    for (const file of tree.files('labels')) for (const [k, v] of parseLabels(file.text())) out.set(prefix + k, v);
  }
  return out;
}
