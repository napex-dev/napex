// `napex docs <query>` and `napex docs build`: what Salesforce's guides say about a class, a member or a topic, and building the index the answer comes from (docs/explanation/design/principles.md).

import { join } from 'node:path';
import ora from 'ora';
import pc from 'picocolors';
import { DocsError, buildDocs, lookup, openDocs, sectionText, type Answer, type MemberEntry, type OpenedIndex, type TopicEntry, type TypeDoc } from '@napex/docs';
import { sym } from '../format.ts';
import { CliError, UsageError, type Invocation } from '../invocation.ts';

/** Lines of a topic printed before the reader is sent to the file. */
const SHOWN_LINES = 80;
const SHOWN_ENTRIES = 12;

/** Runs `work`, with a DocsError as the command's one-line failure. */
async function orFail<T>(work: () => T | Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (err) {
    if (err instanceof DocsError) throw new CliError(err.message, 1);
    throw err;
  }
}

export async function docsBuildCommand(inv: Invocation): Promise<void> {
  const spinner = inv.json ? null : ora({ text: 'building the docs index', indent: 1 }).start();
  const report = await orFail(() => buildDocs({ refresh: inv.has('--refresh'), progress: (m) => spinner && (spinner.text = m) })).catch((err: Error) => {
    spinner?.stop();
    throw err;
  });
  spinner?.stop();
  const { dir, index, files, lost } = report;
  if (inv.json) console.log(JSON.stringify({ dir, version: index.version, files, topics: index.topics.length, members: index.members.length, lost }, null, 2));
  else {
    console.log(` ${sym.pass} docs index v${index.version}: ${index.members.length} members, ${index.topics.length} topics in ${files} files`);
    console.log(pc.dim(`   ${dir}`));
    if (lost.length) console.log(pc.yellow(`   ${lost.length} headings not found; their text is under the topic before them: ${lost.slice(0, 5).join('; ')}`));
  }
}

export async function docsCommand(inv: Invocation): Promise<void> {
  const query = inv.args.join(' ');
  if (!query) throw new UsageError();
  const opened = await orFail(openDocs);
  const answer = lookup(opened, query, { textOnly: inv.has('--text') });
  if (inv.json) console.log(JSON.stringify({ version: opened.index.version, dir: opened.dir, ...answer }, null, 2));
  else console.log(render(opened, query, answer));
  process.exitCode = answer.found === 'nothing' ? 1 : 0;
}

function render(opened: OpenedIndex, query: string, answer: Answer): string {
  const place = (t: { file: string; line: number }) => pc.dim(`${join(opened.dir, t.file)}:${t.line}`);
  const cite = (guide: string, page: number) => pc.dim(`${opened.index.guides.find((g) => g.name === guide)!.title} v${opened.index.version}, PDF page ${page}`);
  const more = (shown: number, total: number) => (total > shown ? [pc.dim(` … ${total - shown} more (--json lists them all)`)] : []);
  const crumbs = (t: TopicEntry) => [...t.path.slice(1), t.title].join(' › ');

  switch (answer.found) {
    case 'member':
      return [...answer.members.slice(0, SHOWN_ENTRIES).map((m) => memberBlock(m, cite('salesforce_apex_reference_guide', m.page), place(m))), ...more(SHOWN_ENTRIES, answer.members.length)].join('\n\n');
    case 'type':
      return answer.types.slice(0, 3).map((t) => typeBlock(opened, t, cite(t.topic.guide, t.topic.page), place(t.topic))).join('\n\n');
    case 'type-only': {
      const { type, member, mentions, elsewhere } = answer;
      const silent = elsewhere.length ? '' : ': the docs are silent, so record it';
      return [
        ` ${sym.none} ${pc.bold(`${type.namespace}.${type.name}`)} is documented; it has no documented member ${pc.bold(member)}  ${cite(type.topic.guide, type.topic.page)}`,
        ...(mentions.length ? [`   its text has the name:`, ...mentions.map((h) => `   ${h.text}\n     ${place({ file: h.topic.file, line: h.line })}`)] : [`   its text never mentions the name${silent}`]),
        ...(elsewhere.length ? ['   documented on other types (an inherited member is documented on the parent only):', ...elsewhere.map((m) => `   ${m.namespace}.${m.className}: ${m.signature}`)] : []),
        `   ${place(type.topic)}`,
      ].join('\n');
    }
    case 'elsewhere':
      return [` ${sym.none} the reference has no type of that name; these types document ${pc.bold(answer.member)}:`, ...answer.elsewhere.map((m) => `   ${m.namespace}.${m.className}: ${m.signature}`)].join('\n');
    case 'topic': {
      const [first, ...rest] = answer.topics;
      if (rest.length) return [...answer.topics.slice(0, SHOWN_ENTRIES).map((t) => ` ${sym.arrow} ${pc.bold(crumbs(t))}  ${cite(t.guide, t.page)}\n   ${place(t)}`), ...more(SHOWN_ENTRIES, answer.topics.length)].join('\n');
      const text = sectionText(opened.dir, first!);
      return [` ${sym.arrow} ${pc.bold(crumbs(first!))}  ${cite(first!.guide, first!.page)}`, `   ${place(first!)}`, '', ...text.slice(0, SHOWN_LINES), ...(text.length > SHOWN_LINES ? [pc.dim(` … ${text.length - SHOWN_LINES} more lines in the file`)] : [])].join('\n');
    }
    case 'text':
      return [
        ` no class, member or topic is named ${pc.bold(query)}; ${answer.total} sections have the words`,
        ...answer.hits.map((h) => ` ${sym.arrow} ${pc.bold(crumbs(h.topic))}  ${cite(h.topic.guide, h.topic.page)}\n   ${h.text.length > 300 ? `${h.text.slice(0, 300)}…` : h.text}\n   ${place({ file: h.topic.file, line: h.line })}`),
        ...more(answer.hits.length, answer.total).map(() => pc.dim(` … ${answer.total - answer.hits.length} more: add a word to narrow it`)),
      ].join('\n');
    case 'nothing':
      return ` ${sym.none} the docs do not mention ${pc.bold(query)}: record it`;
  }
}

/** A member with what is documented about its exceptions and null, and what is not. */
function memberBlock(m: MemberEntry, cite: string, place: string): string {
  const said = (label: string, sentences: string[]) => (sentences.length ? sentences.map((s, i) => `   ${(i ? '' : label).padEnd(11)}${s}`) : [`   ${label.padEnd(11)}${pc.yellow('not documented')}`]);
  return [
    ` ${sym.arrow} ${pc.bold(`${m.namespace}.${m.className}.${m.name}`)}  ${cite}`,
    `   ${m.signature}`,
    ...(m.description ? [`   ${m.description}`] : []),
    ...said('exceptions', m.exceptions),
    ...said('null', m.nulls),
    `   ${place}`,
  ].join('\n');
}

/** A type's own text before its members, then a line per member. */
function typeBlock(opened: OpenedIndex, t: TypeDoc, cite: string, place: string): string {
  const text = sectionText(opened.dir, t.topic).slice(2);
  const members = t.members.map((m) => `   ${m.signature}`);
  return [` ${sym.arrow} ${pc.bold(`${t.namespace}.${t.name}`)}  ${cite}`, `   ${place}`, '', ...text.slice(0, SHOWN_LINES), ...(members.length ? ['', ` ${members.length} documented members`, ...members] : [])].join('\n');
}
