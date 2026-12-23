// Turns a rendered Markdown file into a page: its links lead to the site or to GitHub, its tables scroll and its notes get a style. A dead link stops the build.
import { existsSync } from 'node:fs';
import { posix } from 'node:path';
import type { CollectionEntry } from 'astro:content';
import { getCollection } from 'astro:content';
import { pagesOf, sections, urlOf } from './nav.ts';

type Doc = CollectionEntry<'docs'>;
export const REPO = 'https://github.com/napex-dev/napex';

export const docs = await getCollection('docs');
const byId = new Map(docs.map((doc) => [doc.id, doc]));

const listed = new Set(sections.flatMap((section) => pagesOf(section).map(([id]) => id)));
const unlisted = docs.filter((doc) => !listed.has(doc.id)).map((doc) => doc.id);
const absent = [...listed].filter((id) => !byId.has(id));
if (unlisted.length || absent.length) throw new Error(`src/lib/nav.ts does not match docs/: not listed: ${unlisted.join(', ') || 'none'}; no such page: ${absent.join(', ') || 'none'}`);

export const headingsOf = (doc: Doc) => doc.rendered?.metadata?.headings ?? [];

function resolve(from: Doc, href: string): string {
  if (/^[a-z]+:/i.test(href)) return href;
  const [path, anchor] = href.split('#');
  const file = path ? posix.normalize(posix.join('docs', posix.dirname(from.id), path)) : `docs/${from.id}.md`;
  const target = byId.get(file.replace(/^docs\//, '').replace(/\.md$/, ''));
  const dead = (why: string) => new Error(`docs/${from.id}.md links to ${href}: ${why}`);
  if (!target) {
    if (!existsSync(`../${file}`)) throw dead('no such file');
    return `${REPO}/blob/main/${file}${anchor ? `#${anchor}` : ''}`;
  }
  if (anchor && !headingsOf(target).some((heading) => heading.slug === anchor)) throw dead('no such heading');
  return `${path ? urlOf(target.id) : ''}${anchor ? `#${anchor}` : ''}`;
}

export function htmlOf(doc: Doc): string {
  return (doc.rendered?.html ?? '')
    .replace(/<a href="([^"]*)"/g, (_, href) => `<a href="${resolve(doc, href.replaceAll('&amp;', '&'))}"`)
    // Shiki gives a flag the colour of any other argument.
    .replace(/token-string\)">(\s+--?[a-z])/g, 'token-constant)">$1')
    // A table of two columns stacks on a phone; a wider one scrolls.
    .replace(/<table>([\s\S]*?)<\/table>/g, (table, body) => (body.match(/<th[ >]/g)?.length === 2 ? `<div class="table pairs">${table}</div>` : `<div class="table" tabindex="0" role="region" aria-label="Table">${table}</div>`))
    .replace(/<blockquote>\s*<p>\[!(\w+)\]\s*(?:<br\s*\/?>)?/g, (_, kind) => `<blockquote class="note"><p><strong>${kind[0]}${kind.slice(1).toLowerCase()}</strong> `)
    .replace(/<(h[23]) id="([^"]*)">([\s\S]*?)<\/\1>/g, '<$1 id="$2"><a class="anchor" href="#$2">$3</a></$1>');
}

/** The first paragraph, for search engines and link previews. */
export function summaryOf(doc: Doc): string {
  const text = (doc.rendered?.html.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? '').replace(/<[^>]+>/g, '').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
  return text.length > 160 ? `${text.slice(0, 157).replace(/\s\S*$/, '')}...` : text;
}

/** The Markdown of a page, for agents: its links lead to other Markdown on this site, or to GitHub. */
export const markdownOf = (doc: Doc) => (doc.body ?? '').replace(/\]\(([^)\s]+)\)/g, (_, href) => `](${resolve(doc, href).replace(/^\/([^#]*)/, 'https://napex.dev/$1.md')})`);
