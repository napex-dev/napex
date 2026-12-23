// Lays out the text of a Blob.toPdf on pages, and says whether the org lays it out the same (cases encoding/023 to 028).

import { readMarkup } from './pdf-markup.ts';
import { timesByte, timesWidth } from './pdf-times.ts';

/** A line of text: its bytes in WinAnsi and how far its baseline is below the top of the paper, in dots. */
export interface PdfLine {
  bytes: number[];
  baseline: number;
}

export interface PdfLayout {
  /** The lines of each page. A page may have none, and there is always one page. */
  pages: PdfLine[][];
  /** Whether the markup is of the kind the cases record. Anything else is its text alone, without styles, tables or images. */
  asInTheOrg: boolean;
  /** Whether the text has a character that Times lacks, which leaves nothing. */
  lacksCharacters: boolean;
}

// Lengths are in dots, 80/3 to a point, the unit the org's renderer rounds to.
export const DOT = 0.0375;
/** Half an inch of margin on US Letter. */
const PAGE_TOP = 960;
const PAGE_HEIGHT = 19200;
const LINE_WIDTH = 14080;
/** What a line of 12 point Times takes, and where its baseline is in it. */
const LINE_HEIGHT = 357;
const ASCENT = 287;
/** A width in thousandths of 12 points, in dots. */
const WIDTH_DOTS = 0.32;
const BODY_MARGIN = 160;
const PARAGRAPH_MARGIN = 358;

/** The elements that the cases show, all in one font. */
const RECORDED = new Set(['html', 'head', 'title', 'meta', 'body', 'p', 'div', 'br']);
/** The attributes of those elements that change the page, besides `style`. */
const WITH_EFFECT = new Set(['align', 'background', 'bgcolor', 'clear', 'dir', 'height', 'text', 'width']);
// What follows for elements beyond those is judgment, not recorded: it keeps the text in readable lines, in a file that is marked as not the org's.

/** The elements with a line of their own and the margin of a paragraph. */
const SPACED = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'dl', 'blockquote', 'pre']);
const BLOCKS = new Set([...SPACED, 'html', 'body', 'div', 'li', 'dt', 'dd', 'table', 'tr', 'hr', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside', 'address', 'form', 'fieldset', 'center']);
const CELLS = new Set(['td', 'th']);
const EMPTY = new Set(['br', 'hr', 'img', 'meta', 'link', 'input', 'col', 'base', 'area', 'wbr']);

const breaks = (css: string, side: 'before' | 'after') => new RegExp(`page-break-${side}\\s*:\\s*always`, 'i').test(css);
const ONLY_A_BREAK = /^\s*page-break-(?:before|after)\s*:\s*always\s*;?\s*$/i;

/** What a style sheet says of single classes, the form in which page breaks are written: `.pb { page-break-before: always }`. */
function classStyles(html: string): Map<string, string> {
  const styles = new Map<string, string>();
  for (const [, sheet] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style/gi)) {
    for (const rule of sheet!.replace(/\/\*[\s\S]*?\*\//g, '').split('}')) {
      const [selectors, body] = rule.split('{').slice(-2);
      if (body === undefined) continue;
      for (const selector of selectors!.split(',')) {
        const name = /^\s*(?:\w+)?\.([\w-]+)\s*$/.exec(selector)?.[1];
        if (name) styles.set(name, `${styles.get(name) ?? ''};${body}`);
      }
    }
  }
  return styles;
}

/** The markup's flow down the pages. `y` runs on over all of them, so a margin that crosses a page's end goes on at the next one's top. */
class PageFlow {
  readonly pages: PdfLine[][] = [[]];
  y = BODY_MARGIN;
  /** The margin under the last block, which the next one's collapses with. */
  margin = 0;
  private text = '';
  /** Whether the body has had nothing yet: its first element's own margin is dropped (case encoding/027). */
  first = true;
  /** Whether a line or a break came before. */
  started = false;
  lacksCharacters = false;

  add(text: string): void {
    this.text += text;
  }

  space(size: number): void {
    this.margin = Math.max(this.margin, size);
  }

  /** The body's margin starts the page over for the element that is first in it. */
  body(): void {
    this.space(BODY_MARGIN);
    this.first = true;
  }

  /** Ends the line that is open, if it has text. */
  flush(): void {
    // A word of characters that Times lacks is still a word, with a space on either side (case encoding/023).
    const words = this.text.split(/[ \t\r\n\f]+/).filter((w) => w !== '').map((w) => this.bytesOf(w));
    this.text = '';
    let line: number[] | undefined;
    for (const word of words) {
      const longer = line ? [...line, 0x20, ...word] : word;
      if (line && timesWidth(longer) * WIDTH_DOTS > LINE_WIDTH) {
        this.line(line);
        line = word;
      } else line = longer;
    }
    if (line) this.line(line);
  }

  /** `<br>`: ends the open line, or leaves an empty one. */
  lineBreak(): void {
    if (this.text.trim() !== '') this.flush();
    else {
      this.text = '';
      this.line([]);
    }
  }

  /** On to the next page, unless this one has nothing yet. */
  pageBreak(): void {
    this.margin = 0;
    this.y = Math.ceil(this.y / PAGE_HEIGHT) * PAGE_HEIGHT;
    this.started = true;
    this.first = false;
  }

  /** The margin of the body under the last line can take a page of its own (case encoding/027). */
  end(): PdfLine[][] {
    this.flush();
    this.space(BODY_MARGIN);
    this.page(this.y + this.margin - 1);
    return this.pages;
  }

  private bytesOf(word: string): number[] {
    const bytes: number[] = [];
    for (const character of word) {
      const byte = timesByte(character);
      if (byte !== undefined) bytes.push(byte);
      else if (character > '~') this.lacksCharacters = true;
    }
    return bytes;
  }

  private line(bytes: number[]): void {
    this.y += this.margin;
    this.margin = 0;
    if (Math.floor(this.y / PAGE_HEIGHT) !== Math.floor((this.y + LINE_HEIGHT - 1) / PAGE_HEIGHT)) this.y = Math.ceil(this.y / PAGE_HEIGHT) * PAGE_HEIGHT;
    const lines = this.page(this.y);
    if (bytes.length) lines.push({ bytes, baseline: PAGE_TOP + (this.y % PAGE_HEIGHT) + ASCENT });
    this.y += LINE_HEIGHT;
    this.started = true;
    this.first = false;
  }

  private page(y: number): PdfLine[] {
    const index = Math.floor(y / PAGE_HEIGHT);
    while (this.pages.length <= index) this.pages.push([]);
    return this.pages[index]!;
  }
}

/** The layout of the markup, or null where the org's renderer fails: a break after an empty block that nothing is above. */
export function layoutPdf(html: string): PdfLayout | null {
  const flow = new PageFlow();
  const styles = classStyles(html);
  let asInTheOrg = true;
  const open: { name: string; breakAfter: boolean; before?: { y: number; margin: number } }[] = [];
  let failed = false;
  let bodies = 0;

  const close = () => {
    const { name, breakAfter, before } = open.pop()!;
    if (!BLOCKS.has(name)) return;
    flow.flush();
    // An empty paragraph has no margins of its own once something is above it (cases encoding/023, 028).
    if (before && before.y === flow.y) flow.margin = before.margin;
    else if (SPACED.has(name)) flow.space(PARAGRAPH_MARGIN);
    if (breakAfter) {
      if (!flow.started) failed = true;
      flow.pageBreak();
    }
    flow.first = false;
  };

  for (const token of readMarkup(html)) {
    if (token.kind === 'text') {
      flow.add(token.text);
      continue;
    }
    if (!RECORDED.has(token.name)) asInTheOrg = false;
    if (token.kind === 'close') {
      let at = open.length - 1;
      while (at >= 0 && open[at]!.name !== token.name) at--;
      if (at >= 0) while (open.length > at) close();
      continue;
    }
    const { name, attributes } = token;
    for (const [key, value] of attributes) {
      if (key === 'style' ? !ONLY_A_BREAK.test(value) || !['p', 'div', 'br'].includes(name) : WITH_EFFECT.has(key)) asInTheOrg = false;
    }
    // A break before or after a `<br>` does nothing (case encoding/028).
    if (name === 'br') {
      flow.lineBreak();
      continue;
    }
    if (CELLS.has(name)) flow.add(' ');
    if (BLOCKS.has(name)) {
      flow.flush();
      // A block ends the paragraph that is open (case encoding/025).
      if (open.at(-1)?.name === 'p') close();
      const css = [attributes.get('style'), ...(attributes.get('class') ?? '').split(/\s+/).map((c) => styles.get(c))].join(';');
      if (breaks(css, 'before')) flow.pageBreak();
      if (name === 'body' && bodies++ > 0) flow.body();
      const before = SPACED.has(name) && flow.started ? { y: flow.y, margin: flow.margin } : undefined;
      if (SPACED.has(name) && !flow.first) flow.space(PARAGRAPH_MARGIN);
      if (EMPTY.has(name)) continue;
      open.push({ name, breakAfter: breaks(css, 'after'), before });
      if (token.selfClosing) close();
    } else if (!EMPTY.has(name) && !token.selfClosing) open.push({ name, breakAfter: false });
  }
  while (open.length) close();
  const pages = flow.end();
  return failed ? null : { pages, asInTheOrg, lacksCharacters: flow.lacksCharacters };
}
