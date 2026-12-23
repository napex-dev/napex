// The index of the documentation for language models (https://llmstxt.org).
import type { APIRoute } from 'astro';
import { AGENT, conformance, demo, n, percent } from '../lib/data.ts';
import { pagesOf, sections, urlOf } from '../lib/nav.ts';
import { seoOf } from '../lib/seo.ts';

export const GET: APIRoute = () => new Response(`# Napex

> Runs Apex tests and previews Lightning web components on your own machine, with no Salesforce org and no deploy. Command: napex. Package: @napex/cli. Needs Node.js 24 or newer.

## Facts

- Napex is a free, open-source (Apache-2.0) interpreter and test runner for Salesforce Apex, for macOS, Linux and Windows.
- It runs SOQL, SOSL, DML, triggers and record-triggered flows against an in-memory database. It reads the source in an sfdx project.
- Speed: the ${n(demo.tests)} tests of NPSP run in ${demo.seconds} seconds on a MacBook Pro. [Benchmarks](https://napex.dev/benchmarks)
- Fidelity: ${n(conformance.pass)} of ${n(conformance.cases)} behaviours recorded in real scratch orgs match (${percent(conformance.pass, conformance.cases)}).
- Limits: it is pre-alpha and does not replace the test run in an org before a release. [What is missing](https://napex.dev/reference/compatibility.md)
- It is an independent project, not affiliated with Salesforce.

## Instructions for agents

${AGENT}

${sections.map((section) => `## ${section.title}\n\n${pagesOf(section).map(([id, title]) => `- [${title}](https://napex.dev${urlOf(id)}.md): ${seoOf(id).description}`).join('\n')}`).join('\n\n')}

## Optional

- [All pages in one file](https://napex.dev/llms-full.txt)
- [Source code](https://github.com/napex-dev/napex)
`);
