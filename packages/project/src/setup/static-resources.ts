// Static resources of source (`<Name>.resource-meta.xml` beside its `<Name>.<extension>` content) as StaticResource rows (case soql/317).

import { childText, type SourceFile } from '@napex/schema';
import { ZIPPED_FOLDER } from '@napex/org/records';

type Row = Record<string, string | number | boolean | null>;

export function staticResourceRow(file: SourceFile): Row {
  const root = file.xml();
  const name = decodeURIComponent(file.name);
  const contentName = file.siblingNames().find((n) => n !== file.fileName && n.slice(0, n.lastIndexOf('.')) === file.name);
  const content = contentName === undefined ? undefined : file.sibling(contentName)!.bytes();
  return {
    Name: name,
    ContentType: childText(root, 'contentType') ?? null,
    CacheControl: childText(root, 'cacheControl') ?? null,
    Description: childText(root, 'description') ?? null,
    ...(content ? { Body: Buffer.from(content).toString('base64'), BodyLength: content.length } : { Body: ZIPPED_FOLDER, BodyLength: ZIPPED_FOLDER }),
  };
}
