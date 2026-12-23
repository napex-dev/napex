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

/** Raised with a message for the user: no converter, no network, a guide that did not parse. */
export class DocsError extends Error {}

export interface Guide {
  /** The PDF's file name without its extension. */
  name: string;
  title: string;
  /** Bookmarks down to this depth get a file of their own. */
  fileDepth: number;
}

export const GUIDES: Guide[] = [
  { name: 'salesforce_apex_reference_guide', title: 'Apex Reference Guide', fileDepth: 3 },
  { name: 'salesforce_apex_developer_guide', title: 'Apex Developer Guide', fileDepth: 4 },
  { name: 'salesforce_soql_sosl', title: 'SOQL and SOSL Reference', fileDepth: 2 },
  { name: 'api_meta', title: 'Metadata API Developer Guide', fileDepth: 3 },
  { name: 'apex_api', title: 'SOAP API Developer Guide', fileDepth: 2 },
  { name: 'object_reference', title: 'Object Reference', fileDepth: 3 },
];

export const pdfUrl = (guide: string): string => `https://resources.docs.salesforce.com/latest/latest/en-us/sfdc/pdf/${guide}.pdf`;

/** A section of a guide: a class, a member or a topic. */
export interface TopicEntry {
  guide: string;
  title: string;
  path: string[];
  /** The page of the PDF file, not the number printed on it. */
  page: number;
  /** The Markdown file, relative to the version's folder, and the section's lines in it. */
  file: string;
  line: number;
  end: number;
  /** A heading inside a bookmark's section, whose text is part of that section's too. */
  inside?: true;
}

export interface MemberEntry extends MemberDoc {
  file: string;
  line: number;
  end: number;
}

export interface DocsIndex {
  /** The release the guides are of: `68.0`. */
  version: string;
  guides: { name: string; title: string; pages: number }[];
  topics: TopicEntry[];
  members: MemberEntry[];
}

export const docsRoot = (): string => join(cacheRoot(), 'docs');

/** Raise it when index.json or the Markdown changes shape: worktrees on different commits share the cache, and each reads the index its own code wrote. */
const FORMAT = 1;

/** The folder of a release's index: `v68.0-1`. */
export const indexFolder = (version: string): string => `v${version}-${FORMAT}`;

/** The release an index folder of this format holds; null for any other folder. */
export function versionOf(folder: string): number | null {
  const m = /^v(\d+\.\d+)-(\d+)$/.exec(folder);
  return m && Number(m[2]) === FORMAT ? Number(m[1]) : null;
}

/** A heading that is no bookmark is a topic only when at most this many sections of the guide have it. */
const MAX_USES = 3;

/** One guide's part of the index and its files, from the XML of its PDF. */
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
      // `Usage`, `Fields`, `Signature` stand under many sections and name none of them.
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

/** Downloads with curl: the site leaves its intermediate certificate out, which Node's fetch refuses and the system's own verification completes. */
async function download(guide: string, to: string, dir: string): Promise<void> {
  const part = join(dir, `${guide}.pdf`);
  try {
    await run('curl', ['-fsSL', '--retry', '2', '-o', part, pdfUrl(guide)]);
  } catch (err) {
    throw new DocsError(`could not download ${pdfUrl(guide)}: ${((err as { stderr?: string }).stderr || (err as Error).message).trim()}`);
  }
  // A guide that does not exist can answer with a short text and no error status.
  if (readFileSync(part).subarray(0, 5).toString('latin1') !== '%PDF-') throw new DocsError(`${pdfUrl(guide)} did not answer with a PDF`);
  renameSync(part, to);
}

export interface BuildOptions {
  /** Downloads the PDFs again, for a new release. */
  refresh?: boolean;
  progress?: (message: string) => void;
}

export interface BuildReport {
  dir: string;
  index: DocsIndex;
  files: number;
  /** Bookmarks whose heading was not found on their page. */
  lost: string[];
}

/** Builds the index of the release the PDFs are of. The PDFs stay in the cache; only `refresh` downloads them again. */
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
    // The folder is this command's own output: the new one takes its place whole.
    rmSync(dir, { recursive: true, force: true });
    renameSync(out, dir);
    return { dir, index, files: files.length, lost: parts.flatMap((p) => p.lost) };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
