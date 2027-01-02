// Mapper: string-escapes — what a backslash stands for in a string of Apex, of a query and of a search, and how each refuses one it does not take; the grammar, which knows one set for all, is not shown the others (cases soql/515 to 524, compile/320 to 322, tests/Tst_SoslLikeEscapes).

import { NotImplementedError } from '@napex/apex-model';
import { FieldExpressionContext, PrimaryExpressionContext, QueryContext, SoslLiteralContext, type ApexLexer } from '@apexdevtools/apex-parser';
import type { ParserRuleContext } from 'antlr4';
import type { Loc } from '../ast.ts';
import type { Mapper } from './mapper.ts';

export const INVALID_ESCAPE = 'Invalid Escape Character';

const STRING_OR_COMMENT = /'''[ \t]*\r?\n(?:[^\\]|\\[\s\S])*?'''|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;
const ESCAPE = /\\(u[0-9a-fA-F]{4}|[\s\S])/gu;
const CHARACTERS: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', "'": "'", '"': '"', '\\': '\\' };

const isUnicode = (escape: string) => escape.length === 5;
const isWildcard = (escape: string) => escape === '_' || escape === '%';
const isTaken = (escape: string) => isUnicode(escape) || escape.toLowerCase() in CHARACTERS;
const firstUntaken = (raw: string, takes = isTaken) => [...raw.matchAll(ESCAPE)].map((m) => m[1]!).find((escape) => !takes(escape));
const character = (escape: string) => (isUnicode(escape) ? String.fromCharCode(parseInt(escape.slice(1), 16)) : (CHARACTERS[escape.toLowerCase()] ?? escape));

export function hideEscapes(source: string): string {
  return source.replace(STRING_OR_COMMENT, (part) => (part.startsWith("'") ? part.replace(ESCAPE, (whole, escape: string) => (isTaken(escape) || /[\r\n]/.test(escape) ? whole : '\\\\')) : part));
}

export function showEscapes(lexer: ApexLexer, source: string): void {
  const characters = Array.from(source);
  const { inputStream } = lexer as unknown as { inputStream: { getText(start: number, stop: number): string } };
  inputStream.getText = (start, stop) => characters.slice(start, stop + 1).join('');
}

export function unreadString(written: string, where: string, loc: Loc): void {
  const escape = written.startsWith("'") && firstUntaken(written);
  if (escape) throw new NotImplementedError(`\\${escape} in a string of ${where}`, loc);
}

export function apexString(mp: Mapper, raw: string, ctx: ParserRuleContext): string {
  const escape = firstUntaken(raw);
  if (escape) mp.refuse(`Illegal string literal: Invalid string literal '${raw}'. Illegal character sequence \\${escape}' in string literal.`, ctx);
  return raw.replace(ESCAPE, (_, e: string) => character(e));
}

export function refuseInFind(mp: Mapper, raw: string, ctx: ParserRuleContext): void {
  const escape = firstUntaken(raw);
  if (!escape) return;
  apexString(mp, raw, ctx);
  mp.refuse(searchRefusal(raw, escape), ctx);
}

const searchRefusal = (raw: string, escape: string) => `Invalid string literal '${raw}'. Illegal character sequence '\\${escape}' in string literal.`;

function isInSearch(ctx: ParserRuleContext): boolean {
  let at: ParserRuleContext | undefined = ctx;
  while (at && !(at instanceof QueryContext) && !(at instanceof SoslLiteralContext)) at = at.parentCtx;
  return at instanceof SoslLiteralContext;
}

function isInBrackets(ctx: ParserRuleContext): boolean {
  let root = ctx;
  while (root.parentCtx) root = root.parentCtx;
  return !(root instanceof QueryContext || root instanceof PrimaryExpressionContext);
}

const asQueryText = (raw: string) => raw.replace(ESCAPE, (written, e: string) => (isWildcard(e) ? `\\\\${e}` : character(e) === '\\' ? '\\\\'.repeat(isUnicode(e) ? 1 : 2) : written));

export function queryString(mp: Mapper, raw: string, ctx: ParserRuleContext, isPattern: boolean): string {
  const escape = firstUntaken(raw, (e) => isTaken(e) || (isPattern && isWildcard(e)));
  if (escape) mp.refuse(isInSearch(ctx) ? searchRefusal(raw, escape) : INVALID_ESCAPE, ctx);
  if (!isPattern) return raw.replace(ESCAPE, (_, e: string) => character(e));
  const text = isInBrackets(ctx) ? asQueryText(raw) : raw;
  return text.replace(ESCAPE, (written, e: string) => (e === '\\' || isWildcard(e) ? written : character(e)));
}

export function filterAsQueryText(ctx: ParserRuleContext): string {
  const patterns = isInBrackets(ctx) ? patternsIn(ctx) : [];
  const source = ctx.start.getInputStream()!;
  let from = ctx.start.start;
  let text = '';
  for (const { start, stop } of patterns) {
    text += source.getText(from, start - 1) + asQueryText(source.getText(start, stop));
    from = stop + 1;
  }
  return text + source.getText(from, ctx.stop!.stop);
}

function patternsIn(node: ParserRuleContext): { start: number; stop: number }[] {
  if (node instanceof FieldExpressionContext && node.comparisonOperator().LIKE() && node.value().StringLiteral()) return [node.value().StringLiteral().symbol];
  return (node.children ?? []).flatMap((child) => ('children' in child ? patternsIn(child as ParserRuleContext) : []));
}
