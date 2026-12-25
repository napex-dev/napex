// The sections of a guide: its bookmarks with the blocks under each, and their Markdown, one file per class or topic.

import type { Block } from './blocks.ts';
import type { Bookmark } from './pdf-xml.ts';

export interface Section extends Bookmark {
  path: string[];
  blocks: Block[];
}

export interface MarkdownFile {
  file: string;
  text: string;
  sections: { section: Section; line: number; end: number; headings: Heading[] }[];
}

interface Heading {
  title: string;
  page: number;
  line: number;
  end: number;
}

const squeezed = (s: string): string => s.replace(/[\s™®]+/g, '').toLowerCase();

function heads(heading: string, title: string, loose: boolean): boolean {
  if (heading === title) return true;
  return loose && (heading.includes(title) || (heading.length > 20 && title.startsWith(heading)));
}

function headingAt(blocks: Block[], from: number, b: Bookmark): number {
  const title = squeezed(b.title);
  for (const loose of [false, true]) {
    for (let i = from; i < blocks.length && blocks[i]!.page <= b.page + 1; i++) {
      const x = blocks[i]!;
      if (x.kind === 'heading' && x.page >= b.page && heads(squeezed(x.text), title, loose)) return i;
    }
  }
  return -1;
}

export function sectionsOf(bookmarks: Bookmark[], blocks: Block[]): { sections: Section[]; lost: Bookmark[] } {
  const sections: Section[] = [];
  const lost: Bookmark[] = [];
  const starts: number[] = [];
  let from = 0;
  for (const b of bookmarks) {
    let at = headingAt(blocks, from, b);
    if (at < 0) {
      lost.push(b);
      at = from;
      while (at < blocks.length && blocks[at]!.page < b.page) at++;
      starts.push(at);
      from = at;
    } else {
      starts.push(at);
      from = at + 1;
    }
  }
  const above: string[] = [];
  bookmarks.forEach((b, i) => {
    above.length = Math.min(above.length, b.depth - 1);
    const own = blocks.slice(starts[i], starts[i + 1]);
    const first = own[0];
    if (first?.kind === 'heading' && heads(squeezed(first.text), squeezed(b.title), true)) own.shift();
    sections.push({ ...b, path: [...above], blocks: own });
    above[b.depth - 1] = b.title;
  });
  return { sections, lost };
}

const slug = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || 'section';

const cell = (s: string): string => s.replace(/\|/g, '\\|');

function markdownOf(b: Block, headingLevel: number): string[] {
  switch (b.kind) {
    case 'heading':
      return [`${'#'.repeat(Math.min(6, headingLevel))} ${b.text}`];
    case 'text':
      return [b.indent === 0 ? b.text : `${'  '.repeat(b.indent - 1)}${b.bullet ? '- ' : '  '}${b.text}`];
    case 'code':
      return ['```', ...b.lines, '```'];
    case 'table':
      return [`| ${b.head.map(cell).join(' | ')} |`, `|${' --- |'.repeat(b.head.length)}`, ...b.rows.map((r) => `| ${r.map(cell).join(' | ')} |`)];
  }
}

export function markdownFiles(guide: string, sections: Section[], fileDepth: number): MarkdownFile[] {
  const files: (MarkdownFile & { lines: string[]; root: number })[] = [];
  const taken = new Set<string>();
  for (const section of sections) {
    let file = files.at(-1);
    if (!file || section.depth <= fileDepth) {
      const base = [guide, ...section.path.slice(1).map(slug), slug(section.title)].join('/');
      let name = `${base}.md`;
      for (let n = 2; taken.has(name); n++) name = `${base}-${n}.md`;
      taken.add(name);
      file = { file: name, text: '', sections: [], lines: [], root: section.depth };
      files.push(file);
    }
    const { lines } = file;
    if (lines.length) lines.push('');
    const line = lines.length + 1;
    const level = 1 + section.depth - file.root;
    let page = section.page;
    lines.push(`${'#'.repeat(Math.min(6, level))} ${section.title}`, `<!-- page ${page} -->`);
    const headings: Heading[] = [];
    for (const b of section.blocks) {
      lines.push('');
      if (b.page !== page) lines.push(`<!-- page ${(page = b.page)} -->`, '');
      if (b.kind === 'heading') {
        if (headings.length) headings.at(-1)!.end = lines.length;
        headings.push({ title: b.text, page, line: lines.length + 1, end: 0 });
      }
      lines.push(...markdownOf(b, level + 1));
    }
    if (headings.length) headings.at(-1)!.end = lines.length;
    file.sections.push({ section, line, end: lines.length, headings });
  }
  return files.map(({ file, lines, sections: own }) => ({ file, text: `${lines.join('\n')}\n`, sections: own }));
}
