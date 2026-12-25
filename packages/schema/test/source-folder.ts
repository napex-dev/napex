// What the source tests build a folder of Metadata API files from: texts by path, read through the tree's memory adapter.

import { memoryTree, schemaFromSource, type SourceRead } from '@napex/schema';

export const xmlns = 'xmlns="http://soap.sforce.com/2006/04/metadata"';

export type Files = Record<string, string>;

export const put = (files: Files, rel: string, content: string): void => {
  files[rel] = content;
};

export const schemaOf = (files: Files, namespace?: string): SourceRead => schemaFromSource(memoryTree(files), namespace);
