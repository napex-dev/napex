// The stable releases, newest first: the opening of the notes in .github/release-notes, dated by their git tags. A clone without tags gives no dates.
import { execFileSync } from 'node:child_process';
import type { CollectionEntry } from 'astro:content';
import { getCollection } from 'astro:content';
import { REPO } from './docs.ts';

export interface Release { tag: string; version: string; summary: string; more: boolean; breaking: number; date: string | undefined; commit: string | undefined }

const tags = new Map(execFileSync('git', ['for-each-ref', '--format=%(refname:short) %(creatordate:iso-strict) %(objectname) %(*objectname)', 'refs/tags/v*'], { encoding: 'utf8' })
  .trim().split('\n').map((line) => {
    const [tag, date, object, target] = line.split(' ');
    return [tag, { date, commit: target || object }];
  }));

const partsOf = (notes: CollectionEntry<'releases'>) => {
  const [opening = '', ...sections] = (notes.rendered?.html ?? '').split(/(?=<h2[ >])/);
  const breaking = sections.find((section) => /^<h2[^>]*>Breaking changes</.test(section))?.match(/<li>/g)?.length ?? 0;
  return { breaking, summary: opening.replace(/<pre[\s\S]*?<\/pre>/g, '').replaceAll(`>${REPO}/compare/`, '>'), more: sections.length > 0 };
};

export const releases: Release[] = (await getCollection('releases'))
  .sort((a, b) => b.id.localeCompare(a.id, 'en', { numeric: true }))
  .map((notes) => ({
    tag: notes.id,
    version: notes.id.slice(1),
    ...partsOf(notes),
    date: tags.get(notes.id)?.date,
    commit: tags.get(notes.id)?.commit,
  }));
