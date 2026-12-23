// What the source tests build a folder of Metadata API files from: texts by path, read through the tree's memory adapter.

import { memoryTree, mirrorFromSource, type SourceRead } from '@napex/mirror';

export const xmlns = 'xmlns="http://soap.sforce.com/2006/04/metadata"';

export type Files = Record<string, string>;

/** Puts a file below a source folder. */
export const put = (files: Files, rel: string, content: string): void => {
  files[rel] = content;
};

/** The mirror of a folder of these files. */
export const mirrorOf = (files: Files, namespace?: string): SourceRead => mirrorFromSource(memoryTree(files), namespace);
