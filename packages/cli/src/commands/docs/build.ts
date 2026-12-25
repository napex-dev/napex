// Building the docs index: downloads Salesforce's guides, converts them and writes the Markdown and index.json into the user cache folder, shared by every worktree (docs/explanation/design/principles.md).

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { cacheRoot } from '@napex/project';
import { blocksOf } from './blocks.ts';
import { membersOf, type MemberDoc } from './members.ts';
import { readGuideXml } from './pdf-xml.ts';
import { markdownFiles, sectionsOf, type MarkdownFile } from './sections.ts';

export class DocsError extends Error {}

export interface Guide {
  name: string;
  title: string;
  fileDepth: number;
}

const GUIDES: Guide[] = [
  { name: 'salesforce_apex_reference_guide', title: 'Apex Reference Guide', fileDepth: 3 },
  { name: 'salesforce_apex_developer_guide', title: 'Apex Developer Guide', fileDepth: 4 },
  { name: 'salesforce_soql_sosl', title: 'SOQL and SOSL Reference', fileDepth: 2 },
  { name: 'api_meta', title: 'Metadata API Developer Guide', fileDepth: 3 },
  { name: 'apex_api', title: 'SOAP API Developer Guide', fileDepth: 2 },
  { name: 'object_reference', title: 'Object Reference', fileDepth: 3 },
];

const pdfUrl = (guide: string): string => `https://resources.docs.salesforce.com/latest/latest/en-us/sfdc/pdf/${guide}.pdf`;

export interface TopicEntry {
  guide: string;
  title: string;
  path: string[];
  page: number;
  file: string;
  line: number;
  end: number;
  inside?: true;
}

export interface MemberEntry extends MemberDoc {
  file: string;
  line: number;
  end: number;
}

export interface DocsIndex {
  version: string;
  guides: { name: string; title: string; pages: number }[];
  topics: TopicEntry[];
  members: MemberEntry[];
}

export const docsRoot = (): string => join(cacheRoot(), 'docs');

const FORMAT = 1;

const indexFolder = (version: string): string => `v${version}-${FORMAT}`;

export function versionOf(folder: string): number | null {
  const m = /^v(\d+\.\d+)-(\d+)$/.exec(folder);
  return m && Number(m[2]) === FORMAT ? Number(m[1]) : null;
}

const MAX_USES = 3;

export function indexGuide(guide: Guide, xml: string): { version: string | null; pages: number; files: MarkdownFile[]; topics: TopicEntry[]; members: MemberEntry[]; lost: string[] } {
  const read = readGuideXml(xml);
  const { sections, lost } = sectionsOf(read.bookmarks, blocksOf(read.lines));
  const files = markdownFiles(guide.name, sections, guide.fileDepth);
  const topics: TopicEntry[] = [];
  const members: MemberEntry[] = [];
  const uses = new Map<string, number>();
  for (const f of files) for (const s of f.sections) for (const h of s.headings) uses.set(h.title, (uses.get(h.title) ?? 0) + 1);
  for (const { file, sections: own } of files) {
    for (const { section, line, end, headings } of own) {
      topics.push({ guide: guide.name, title: section.title, path: section.path, page: section.page, file, line, end });
      for (const { title, ...at } of headings) if (uses.get(title)! <= MAX_USES) topics.push({ guide: guide.name, title, path: [...section.path, section.title], file, ...at, inside: true });
      if (guide.name === 'salesforce_apex_reference_guide') for (const m of membersOf(section)) members.push({ ...m, file, line, end });
    }
  }
  return { version: read.version, pages: read.pages, files, topics, members, lost: lost.map((b) => `${b.title} (page ${b.page})`) };
}

const run = promisify(execFile);

async function xmlOf(pdf: string, dir: string, name: string): Promise<string> {
  const out = join(dir, name);
  try {
    await run('pdftohtml', ['-xml', '-i', '-q', '-enc', 'UTF-8', pdf, out], { maxBuffer: 64 * 1024 * 1024 });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') throw new DocsError('pdftohtml is not installed: it comes with poppler (brew install poppler)');
    throw new DocsError(`pdftohtml failed on ${pdf}: ${(err as Error).message}`);
  }
  return readFileSync(`${out}.xml`, 'utf8');
}

async function download(guide: string, to: string, dir: string): Promise<void> {
  const part = join(dir, `${guide}.pdf`);
  try {
    await run('curl', ['-fsSL', '--retry', '2', '-o', part, pdfUrl(guide)]);
  } catch (err) {
    throw new DocsError(`could not download ${pdfUrl(guide)}: ${((err as { stderr?: string }).stderr || (err as Error).message).trim()}`);
  }
  if (readFileSync(part).subarray(0, 5).toString('latin1') !== '%PDF-') throw new DocsError(`${pdfUrl(guide)} did not answer with a PDF`);
  renameSync(part, to);
}

export interface BuildOptions {
  refresh?: boolean;
  progress?: (message: string) => void;
}

export interface BuildReport {
  dir: string;
  index: DocsIndex;
  files: number;
  lost: string[];
}

export async function buildDocs({ refresh = false, progress = () => {} }: BuildOptions = {}): Promise<BuildReport> {
  const root = docsRoot();
  const pdfs = join(root, 'pdf');
  mkdirSync(pdfs, { recursive: true });
  const work = mkdtempSync(join(root, '.build-'));
  try {
    const parts = await Promise.all(
      GUIDES.map(async (guide) => {
        const pdf = join(pdfs, `${guide.name}.pdf`);
        if (refresh || !existsSync(pdf)) {
          progress(`downloading ${guide.title}`);
          await download(guide.name, pdf, work);
        }
        const part = indexGuide(guide, await xmlOf(pdf, work, guide.name));
        progress(`read ${guide.title}: ${part.pages} pages`);
        return part;
      }),
    );
    const versions = [...new Set(parts.map((p) => p.version))];
    if (versions.length !== 1 || !versions[0]) throw new DocsError(`the guides are not of one release (${versions.join(', ')}): build with --refresh`);
    const index: DocsIndex = {
      version: versions[0],
      guides: GUIDES.map((g, i) => ({ name: g.name, title: g.title, pages: parts[i]!.pages })),
      topics: parts.flatMap((p) => p.topics),
      members: parts.flatMap((p) => p.members),
    };
    const files = parts.flatMap((p) => p.files);
    const out = join(work, 'out');
    for (const dir of new Set(files.map((f) => dirname(f.file)))) mkdirSync(join(out, dir), { recursive: true });
    for (const f of files) writeFileSync(join(out, f.file), f.text);
    writeFileSync(join(out, 'index.json'), JSON.stringify(index));
    const dir = join(root, indexFolder(index.version));
    rmSync(dir, { recursive: true, force: true });
    renameSync(out, dir);
    return { dir, index, files: files.length, lost: parts.flatMap((p) => p.lost) };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
