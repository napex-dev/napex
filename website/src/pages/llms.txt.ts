// The index of the documentation for language models (https://llmstxt.org).
import type { APIRoute } from 'astro';
import { AGENT } from '../lib/data.ts';
import { docs, summaryOf } from '../lib/docs.ts';
import { pagesOf, sections, urlOf } from '../lib/nav.ts';

const about = (id: string) => summaryOf(docs.find((doc) => doc.id === id)!);
export const GET: APIRoute = () => new Response(`# Napex

> Runs Apex tests and previews Lightning web components on your own machine, with no Salesforce org and no deploy. Command: napex. Package: @napex/cli. Needs Node.js 24 or newer.

## Instructions for agents

${AGENT}

${sections.map((section) => `## ${section.title}\n\n${pagesOf(section).map(([id, title]) => `- [${title}](https://napex.dev${urlOf(id)}.md): ${about(id)}`).join('\n')}`).join('\n\n')}

## Optional

- [All pages in one file](https://napex.dev/llms-full.txt)
- [Source code](https://github.com/napex-dev/napex)
`);
