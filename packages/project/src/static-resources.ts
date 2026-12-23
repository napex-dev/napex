// Static resources of source (`<Name>.resource-meta.xml` beside its `<Name>.<extension>` content) as StaticResource rows (case soql/317).

import type { SourceFile } from '@napex/mirror';

type Row = Record<string, string | number | boolean | null>;

const tag = (xml: string, name: string): string | null => new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(xml)?.[1] ?? null;

/**
 * The row of the resource whose metadata file this is, without an Id. A resource kept as a folder, which a deploy zips,
 * has no Body: the org's zip cannot be made again here.
 */
export function staticResourceRow(file: SourceFile): Row {
  const xml = file.text();
  const name = decodeURIComponent(file.name);
  const contentName = file.siblingNames().find((n) => n !== file.fileName && n.slice(0, n.lastIndexOf('.')) === file.name);
  const content = contentName === undefined ? undefined : file.sibling(contentName)!.bytes();
  return {
    Name: name,
    ContentType: tag(xml, 'contentType'),
    CacheControl: tag(xml, 'cacheControl'),
    Description: tag(xml, 'description'),
    ...(content && { Body: Buffer.from(content).toString('base64'), BodyLength: content.length }),
  };
}
