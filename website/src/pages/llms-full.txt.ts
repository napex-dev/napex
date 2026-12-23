// The whole documentation in one file, for language models.
import type { APIRoute } from 'astro';
import { docs, markdownOf } from '../lib/docs.ts';
import { pagesOf, sections, urlOf } from '../lib/nav.ts';

export const GET: APIRoute = () => new Response(sections.flatMap((section) => pagesOf(section).map(([id]) => `<!-- https://napex.dev${urlOf(id)} -->\n\n${markdownOf(docs.find((doc) => doc.id === id)!).trim()}\n`)).join('\n---\n\n'));
