// Lays out the text of a Blob.toPdf on pages, and says whether the org lays it out the same (cases encoding/023 to 028).

import { readMarkup } from './pdf-markup.ts';
import { timesByte, timesWidth } from './pdf-times.ts';

export interface PdfLine {
  bytes: number[];
  baseline: number;
}

export interface PdfLayout {
  pages: PdfLine[][];
  asInTheOrg: boolean;
  lacksCharacters: boolean;
}

export const DOT = 0.0375;
const PAGE_TOP = 960;
const PAGE_HEIGHT = 19200;
const LINE_WIDTH = 14080;
const LINE_HEIGHT = 357;
const ASCENT = 287;
const WIDTH_DOTS = 0.32;
const BODY_MARGIN = 160;
const PARAGRAPH_MARGIN = 358;

const RECORDED = new Set(['html', 'head', 'title', 'meta', 'body', 'p', 'div', 'br']);
const WITH_EFFECT = new Set(['align', 'background', 'bgcolor', 'clear', 'dir', 'height', 'text', 'width']);

const SPACED = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'dl', 'blockquote', 'pre']);
const BLOCKS = new Set([...SPACED, 'html', 'body', 'div', 'li', 'dt', 'dd', 'table', 'tr', 'hr', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside', 'address', 'form', 'fieldset', 'center']);
const CELLS = new Set(['td', 'th']);
const EMPTY = new Set(['br', 'hr', 'img', 'meta', 'link', 'input', 'col', 'base', 'area', 'wbr']);

const breaks = (css: string, side: 'before' | 'after') => new RegExp(`page-break-${side}\\s*:\\s*always`, 'i').test(css);
const ONLY_A_BREAK = /^\s*page-break-(?:before|after)\s*:\s*always\s*;?\s*$/i;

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

class PageFlow {
  readonly pages: PdfLine[][] = [[]];
  y = BODY_MARGIN;
  margin = 0;
  private text = '';
  first = true;
  started = false;
  lacksCharacters = false;

  add(text: string): void {
    this.text += text;
  }

  space(size: number): void {
    this.margin = Math.max(this.margin, size);
  }

  body(): void {
    this.space(BODY_MARGIN);
    this.first = true;
  }

  flush(): void {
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

  lineBreak(): void {
    if (this.text.trim() !== '') this.flush();
    else {
      this.text = '';
      this.line([]);
    }
  }

  pageBreak(): void {
    this.margin = 0;
    this.y = Math.ceil(this.y / PAGE_HEIGHT) * PAGE_HEIGHT;
    this.started = true;
    this.first = false;
  }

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
    if (name === 'br') {
      flow.lineBreak();
      continue;
    }
    if (CELLS.has(name)) flow.add(' ');
    if (BLOCKS.has(name)) {
      flow.flush();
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
