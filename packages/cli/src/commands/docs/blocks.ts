// The lines of a guide as blocks: headings, paragraphs, list items, code and tables, joined over page breaks.

import { textOf, type Line, type Run } from './pdf-xml.ts';

export type Block = { page: number } & (
  | { kind: 'heading'; text: string; size: number }
  | { kind: 'text'; text: string; indent: number; bullet: boolean }
  | { kind: 'code'; lines: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
);

const NEXT_LINE = 23;
const CODE_CHAR = 7.75;

interface Table {
  block: Block & { kind: 'table' };
  lefts: number[];
  keyBase: number;
  headBase: number;
}

const same = (a: string[], b: string[]): boolean => a.length === b.length && a.every((x, i) => x === b[i]);

export function blocksOf(lines: Line[]): Block[] {
  const out: Block[] = [];
  let table: Table | null = null;
  let prev: Line | null = null;
  let bullets: number[] = [];
  let codeLeft = 0;
  let contents = Infinity;

  for (const line of lines) {
    const { page, base, runs } = line;
    const left = runs[0]!.left;
    const turned = prev !== null && prev.page !== page;
    const gap = prev === null || turned ? Infinity : base - prev.base;
    const close = gap <= NEXT_LINE;
    const last = out.at(-1);
    prev = line;

    if (runs.some((r) => r.role === 'heading')) contents = Infinity;
    if (left >= contents) continue;
    contents = textOf(runs).trim() === 'IN THIS SECTION:' ? left + 10 : Infinity;
    if (contents < Infinity) continue;

    if (runs.some((r) => r.role === 'heading') && !runs.some((r) => r.role === 'text')) {
      table = null;
      bullets = [];
      const size = Math.max(...runs.filter((r) => r.role === 'heading').map((r) => r.size));
      const text = textOf(runs).trim();
      if (last?.kind === 'heading' && last.size === size && gap <= size * 1.6) last.text += ` ${text}`;
      else out.push({ kind: 'heading', page, text, size });
      continue;
    }

    if (runs.length > 1 && runs.every((r) => r.role === 'tablehead')) {
      bullets = [];
      const head = runs.map((r) => r.text.trim());
      const lefts = runs.map((r) => r.left);
      if (table && turned && same(table.block.head, head)) Object.assign(table, { lefts, keyBase: -Infinity });
      else {
        const block = { kind: 'table' as const, page, head, rows: [] };
        out.push(block);
        table = { block, lefts, keyBase: -Infinity, headBase: base };
      }
      continue;
    }

    if (table) {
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

function codeOf(runs: Run[]): string {
  let out = '';
  let right = runs[0]!.left;
  for (const r of runs) {
    out += ' '.repeat(Math.max(0, Math.round((r.left - right) / CODE_CHAR))) + r.text;
    right = r.right;
  }
  return out.trimEnd();
}

function addToTable(table: Table, runs: Run[], base: number, turned: boolean): void {
  const { block, lefts } = table;
  const cells = lefts.map((l, i) => runs.filter((r) => r.left >= l - 4 && r.left < (lefts[i + 1] ?? Infinity) - 4));
  const key = cells[0]!.length > 0;
  if (block.rows.length === 0 || (key && (turned || base < table.keyBase || base - table.keyBase > NEXT_LINE))) block.rows.push(lefts.map(() => ''));
  if (key) table.keyBase = base;
  const row = block.rows.at(-1)!;
  cells.forEach((cell, i) => {
    if (cell.length) row[i] = `${row[i]} ${textOf(cell).trim()}`.trim();
  });
}
