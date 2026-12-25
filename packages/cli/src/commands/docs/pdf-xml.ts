// Reading a guide's PDF as `pdftohtml -xml` prints it: the bookmark tree, and each page's text runs joined into lines with the role their font gives them.

type Role = 'heading' | 'code' | 'bullet' | 'tablehead' | 'text';

export interface Run {
  left: number;
  right: number;
  text: string;
  role: Role;
  size: number;
}

export interface Line {
  page: number;
  base: number;
  runs: Run[];
}

export interface Bookmark {
  title: string;
  page: number;
  depth: number;
}

export interface GuideXml {
  bookmarks: Bookmark[];
  lines: Line[];
  pages: number;
  version: string | null;
}

const BODY_TOP = 90;
const BODY_BOTTOM = 1105;
const SAME_LINE = 3;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function plain(markup: string): string {
  return markup
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (all, dec: string, hex: string, name: string) => (dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : (ENTITIES[name] ?? all)))
    .replace(/\u200b/g, '')
    .replace(/\u00a0/g, ' ');
}

function roleOf(font: { size: number; family: string; color: string }, text: string): Role {
  const { size, family, color } = font;
  if (family.startsWith('VAGRoundedStd')) {
    if (color === '#424245') return 'tablehead';
    if (color === '#009ddb' && size < 17) return 'bullet';
    return size >= 17 || (family === 'VAGRoundedStd' && color === '#000000') ? 'heading' : 'text';
  }
  if (family.startsWith('Courier')) return size >= 16 && text.trim() ? 'heading' : 'code';
  return size >= 17 ? 'heading' : 'text';
}

function linesOf(page: number, runs: (Run & { base: number })[]): Line[] {
  const lines: Line[] = [];
  for (const { base, ...run } of runs.sort((a, b) => a.base - b.base)) {
    const last = lines.at(-1);
    if (last && base - last.base <= SAME_LINE) last.runs.push(run);
    else lines.push({ page, base, runs: [run] });
  }
  for (const l of lines) l.runs.sort((a, b) => a.left - b.left);
  return lines;
}

export function readGuideXml(xml: string): GuideXml {
  const fonts = new Map<string, { size: number; family: string; color: string }>();
  const bookmarks: Bookmark[] = [];
  const lines: Line[] = [];
  let page = 0;
  let depth = 0;
  let version: string | null = null;
  let runs: (Run & { base: number })[] = [];
  for (const row of xml.split('\n')) {
    let m: RegExpExecArray | null;
    if ((m = /^<text top="(-?\d+)" left="(-?\d+)" width="(-?\d+)" height="(-?\d+)" font="(\d+)">(.*)<\/text>$/.exec(row))) {
      const [top, left, width, height] = m.slice(1, 5).map(Number) as [number, number, number, number];
      const text = plain(m[6]!);
      version ??= /^Version (\d+\.\d+),/.exec(text)?.[1] ?? null;
      if (!text.trim() || top < BODY_TOP || top > BODY_BOTTOM) continue;
      const font = fonts.get(m[5]!)!;
      runs.push({ left, right: left + width, text, role: roleOf(font, text), size: font.size, base: top + height });
    } else if ((m = /<fontspec id="(\d+)" size="(-?\d+)" family="(?:[^"+]*\+)?([^"]*)" color="([^"]*)"/.exec(row))) {
      fonts.set(m[1]!, { size: Number(m[2]), family: m[3]!, color: m[4]!.toLowerCase() });
    } else if ((m = /^<page number="(\d+)"/.exec(row))) {
      page = Number(m[1]);
      runs = [];
    } else if (row.startsWith('</page>')) {
      for (const l of linesOf(page, runs)) lines.push(l);
    } else if (row.startsWith('<outline>')) depth++;
    else if (row.startsWith('</outline>')) depth--;
    else if ((m = /^<item page="(\d+)">(.*)<\/item>$/.exec(row))) bookmarks.push({ title: plain(m[2]!).replace(/\s+/g, ' ').trim(), page: Number(m[1]), depth });
  }
  const first = bookmarks[0]?.page ?? 1;
  return { bookmarks, lines: lines.filter((l) => l.page >= first), pages: page, version };
}

export function textOf(runs: Run[]): string {
  let out = '';
  let right = 0;
  for (const r of runs) {
    if (out && r.left - right > 2 && !out.endsWith(' ') && !r.text.startsWith(' ')) out += ' ';
    out += r.text;
    right = r.right;
  }
  return out.trimEnd();
}
