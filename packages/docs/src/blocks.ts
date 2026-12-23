// The lines of a guide as blocks: headings, paragraphs, list items, code and tables, joined over page breaks.

import { textOf, type Line, type Run } from './pdf-xml.ts';

export type Block = { page: number } & (
  | { kind: 'heading'; text: string; size: number }
  /** `indent` counts the list levels the paragraph sits in; `bullet` starts an item. */
  | { kind: 'text'; text: string; indent: number; bullet: boolean }
  | { kind: 'code'; lines: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
);

/** Text lines are 19 to 20 px apart; a new paragraph starts further down. */
const NEXT_LINE = 23;
/** The width of one character of code. */
const CODE_CHAR = 7.75;

interface Table {
  block: Block & { kind: 'table' };
  lefts: number[];
  /** Baseline of the last line that had text in the first column. */
  keyBase: number;
  headBase: number;
}

const same = (a: string[], b: string[]): boolean => a.length === b.length && a.every((x, i) => x === b[i]);

export function blocksOf(lines: Line[]): Block[] {
  const out: Block[] = [];
  let table: Table | null = null;
  let prev: Line | null = null;
  /** Left edges of the open list items, outermost first. */
  let bullets: number[] = [];
  let codeLeft = 0;
  /** Lines from this left edge on are entries of an open "In this section" list. */
  let contents = Infinity;

  for (const line of lines) {
    const { page, base, runs } = line;
    const left = runs[0]!.left;
    const turned = prev !== null && prev.page !== page;
    const gap = prev === null || turned ? Infinity : base - prev.base;
    const close = gap <= NEXT_LINE;
    const last = out.at(-1);
    prev = line;

    // The list of what a section holds repeats the headings and first sentences that follow it.
    if (runs.some((r) => r.role === 'heading')) contents = Infinity;
    if (left >= contents) continue;
    contents = textOf(runs).trim() === 'IN THIS SECTION:' ? left + 10 : Infinity;
    if (contents < Infinity) continue;

    // A chapter's opening page sets its summary beside the text: that line is no heading.
    if (runs.some((r) => r.role === 'heading') && !runs.some((r) => r.role === 'text')) {
      table = null;
      bullets = [];
      const size = Math.max(...runs.filter((r) => r.role === 'heading').map((r) => r.size));
      const text = textOf(runs).trim();
      // A long heading runs over two lines.
      if (last?.kind === 'heading' && last.size === size && gap <= size * 1.6) last.text += ` ${text}`;
      else out.push({ kind: 'heading', page, text, size });
      continue;
    }

    if (runs.length > 1 && runs.every((r) => r.role === 'tablehead')) {
      bullets = [];
      const head = runs.map((r) => r.text.trim());
      const lefts = runs.map((r) => r.left);
      // The head is printed again where the table goes on over a page.
      if (table && turned && same(table.block.head, head)) Object.assign(table, { lefts, keyBase: -Infinity });
      else {
        const block = { kind: 'table' as const, page, head, rows: [] };
        out.push(block);
        table = { block, lefts, keyBase: -Infinity, headBase: base };
      }
      continue;
    }

    if (table) {
      // Cells are set in by a few px; text at the page's margin is after the table.
      if (left >= table.lefts[0]! - 2) {
        addToTable(table, runs, base, turned);
        continue;
      }
      table = null;
    }

    if (runs[0]!.role === 'bullet') {
      bullets = [...bullets.filter((b) => b < left - 4), left];
      const text = textOf(runs.slice(1)).trim();
      const mark = runs[0]!.text.trim();
      out.push({ kind: 'text', page, text: /^\d/.test(mark) ? `${mark} ${text}` : text, indent: bullets.length, bullet: true });
      continue;
    }
    bullets = bullets.filter((b) => b < left - 4);

    const code = runs.every((r) => r.role === 'code');
    const wraps = last?.kind === 'text' && last.indent === bullets.length && (close || (turned && !/[.:!?]$/.test(last.text)));
    if (code && !(wraps && close)) {
      if (last?.kind === 'code') {
        // Blank lines inside code leave a gap of whole lines.
        last.lines.push(`${' '.repeat(Math.max(0, Math.round((left - codeLeft) / CODE_CHAR)))}${codeOf(runs)}`);
      } else {
        codeLeft = left;
        out.push({ kind: 'code', page, lines: [codeOf(runs)] });
      }
      continue;
    }
    const text = textOf(runs).trim();
    if (wraps) last.text += ` ${text}`;
    else out.push({ kind: 'text', page, text, indent: bullets.length, bullet: false });
  }
  return out;
}

/** A line of code, with the spaces the gaps between its runs stand for. */
function codeOf(runs: Run[]): string {
  let out = '';
  let right = runs[0]!.left;
  for (const r of runs) {
    out += ' '.repeat(Math.max(0, Math.round((r.left - right) / CODE_CHAR))) + r.text;
    right = r.right;
  }
  return out.trimEnd();
}

/** Puts a line's runs in the columns of the open table: a new row starts where the first column has text that is not the next line of the row's own. */
function addToTable(table: Table, runs: Run[], base: number, turned: boolean): void {
  const { block, lefts } = table;
  const cells = lefts.map((l, i) => runs.filter((r) => r.left >= l - 4 && r.left < (lefts[i + 1] ?? Infinity) - 4));
  const key = cells[0]!.length > 0;
  // The first column's second line belongs to the same row; so does everything without a first column.
  if (block.rows.length === 0 || (key && (turned || base < table.keyBase || base - table.keyBase > NEXT_LINE))) block.rows.push(lefts.map(() => ''));
  if (key) table.keyBase = base;
  const row = block.rows.at(-1)!;
  cells.forEach((cell, i) => {
    if (cell.length) row[i] = `${row[i]} ${textOf(cell).trim()}`.trim();
  });
}
