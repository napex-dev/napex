// The index of the documentation for language models (https://llmstxt.org).
import type { APIRoute } from 'astro';
import { AGENT, conformance, demo, n, percent } from '../lib/data.ts';
import { components, modules } from '../lib/lightning.ts';
import { groups, LABELS, topics } from '../lib/platform.ts';
import { supported } from '../lib/supported.ts';
import { pagesOf, sections, urlOf } from '../lib/nav.ts';
import { seoOf } from '../lib/seo.ts';

export const GET: APIRoute = () => new Response(`# Napex

> Runs Apex tests and previews Lightning web components on your own machine, with no Salesforce org and no deploy. Command: napex. Package: @napex/cli. Needs Node.js 24 or newer.

## Facts

- Napex is a free, open-source (Apache-2.0) interpreter and test runner for Salesforce Apex, for macOS, Linux and Windows.
- It runs SOQL, SOSL, DML, triggers and record-triggered flows against an in-memory database. It reads the source in an sfdx project.
- Speed: the ${n(demo.tests)} tests of NPSP run in ${demo.seconds} seconds on a MacBook Pro. [Benchmarks](https://napex.dev/benchmarks)
- Fidelity: ${n(conformance.pass)} of ${n(conformance.cases)} behaviours recorded in real scratch orgs match (${percent(conformance.pass, conformance.cases)}).
- Supported Apex: ${n(supported.methods)} methods in ${supported.classes} classes of the Apex Reference Guide. [Search them](https://napex.dev/features)
- Supported Lightning web components, in the component preview: ${components.runs.length} of ${components.all} base components. Not built yet: ${components.missing.join(', ')}. Modules: ${modules.filter(({ built }) => built).map(({ name, count }) => `${name} (${count.toLowerCase()})`).join(', ')}.
- Limits: it is pre-alpha and does not replace the test run in an org before a release. [What is missing](https://napex.dev/reference/compatibility.md)
- It is an independent project, not affiliated with Salesforce.

## Platform features

How Napex handles ${topics.length} platform features. The list may not be complete.

${groups.map((group) => group.areas.map((area) => `### ${group.name}: ${area.name}\n\n${area.topics.map((topic) => `- ${topic.name} (${LABELS[topic.state].toLowerCase()}): ${topic.text}`).join('\n')}`).join('\n\n')).join('\n\n')}

## Instructions for agents

${AGENT}

${sections.map((section) => `## ${section.title}\n\n${pagesOf(section).map(([id, title]) => `- [${title}](https://napex.dev${urlOf(id)}.md): ${seoOf(id).description}`).join('\n')}`).join('\n\n')}

## Optional

- [All pages in one file](https://napex.dev/llms-full.txt)
- [Source code](https://github.com/napex-dev/napex)
`);
