// The words in the string values of the source's custom metadata records: where a record names a class that code loads with `Type.forName` (Async Lib's `LoggerClass`, a handler registry).

import { customMetadataUnder } from '@napex/mirror';
import type { Project } from './sources.ts';

const recordWords = new WeakMap<Project, Set<string>>();

/** The words in the string values of the source's custom metadata records, lowercase. Read from the source folders only. */
export function recordStringWords(project: Project): Set<string> {
  let words = recordWords.get(project);
  if (words) return words;
  words = new Set();
  for (const { tree } of project.sources) {
    for (const records of customMetadataUnder(tree).values()) {
      for (const record of records) {
        // Every part of a dotted name: code may strip the namespace from `ns.Handler` before it loads the class.
        for (const v of Object.values(record)) if (typeof v === 'string') for (const w of v.match(/[A-Za-z_][A-Za-z0-9_.]*/g) ?? []) for (const part of [w, ...w.split('.')]) words.add(part.toLowerCase());
      }
    }
  }
  recordWords.set(project, words);
  return words;
}
