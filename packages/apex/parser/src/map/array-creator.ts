// Mapper: array-creator — `new T[][]{}`: the grammar takes one `[]` after the type, so the others are hidden from it and counted, and the forms the org refuses are worded as it words them (cases compile/263 to 266). It words them for a class alone.

import {
  ApexLexer,
  Arth2ExpressionContext,
  ArrayExpressionContext,
  ArrayInitializerContext,
  AssignExpressionContext,
  CastExpressionContext,
  CoalExpressionContext,
  CondExpressionContext,
  CreatorContext,
  DotExpressionContext,
  EnhancedForControlContext,
  EqualityExpressionContext,
  ExpressionListContext,
  ExpressionStatementContext,
  FieldDeclarationContext,
  InstanceOfExpressionContext,
  LocalVariableDeclarationContext,
  LogOrExpressionContext,
  MapCreatorRestPairContext,
  NewExpressionContext,
  ParExpressionContext,
  ReturnStatementContext,
  SubExpressionContext,
  ThrowStatementContext,
  VariableDeclaratorContext,
  VariableDeclaratorsContext,
  type ApexParser,
  type ArrayCreatorRestContext,
} from '@apexdevtools/apex-parser';
import type { ParserRuleContext, Token as SourceToken } from 'antlr4';
import { NotImplementedError } from '@napex/apex-model';
import type { Mapper } from './mapper.ts';

type Token = { type: number; channel: number; text: string; line: number; column: number };
export type Refusal = { line: number; col: number; message: string; org: true };
type ArrayOfArrays = { depth: number; sized: Token | undefined };

const PASSED_THROUGH = [
  Arth2ExpressionContext, ArrayExpressionContext, AssignExpressionContext, CastExpressionContext, CoalExpressionContext, CondExpressionContext, CreatorContext, DotExpressionContext,
  EqualityExpressionContext, InstanceOfExpressionContext, LogOrExpressionContext, NewExpressionContext, VariableDeclaratorContext, VariableDeclaratorsContext,
];
const creators = new WeakMap<object, ArrayOfArrays>();
const WITHOUT_BRACES: Record<string, string> = { ';': "Expecting '{' but was: ';'", ')': "Expecting '{' but was: ')'", '(': "Missing '{' at '('" };

const at = (t: Token, message: string): Refusal => ({ line: t.line, col: t.column + 1, message, org: true });

export function arrayDepth(mp: Mapper, rest: ArrayCreatorRestContext): number {
  const found = creators.get(rest.start as SourceToken);
  if (!found) return 0;
  if (found.sized) mp.refusals.push(at(found.sized, sizedRefusal(rest)));
  return found.depth;
}

function sizedRefusal(rest: ParserRuleContext): string {
  for (let ctx = rest as ParserRuleContext; ctx.parentCtx; ctx = ctx.parentCtx as ParserRuleContext) {
    const parent = ctx.parentCtx as ParserRuleContext;
    const child = (parent.children as unknown[]).indexOf(ctx);
    const message = expectedBy(parent, child);
    if (message) return message;
    if (!PASSED_THROUGH.some((type) => parent instanceof type)) break;
  }
  throw new NotImplementedError('a sized array of arrays in this position');
}

function expectedBy(ctx: ParserRuleContext, child: number): string | undefined {
  if (ctx instanceof CondExpressionContext) return child === 2 ? "Missing ':' at '['" : undefined;
  if (ctx instanceof MapCreatorRestPairContext) return child === 0 ? "Missing '=>' at '['" : "Missing '}' at '['";
  if (ctx instanceof ArrayExpressionContext) return child === 2 ? "Extra ']', at '['." : undefined;
  if (ctx instanceof SubExpressionContext || ctx instanceof ParExpressionContext || ctx instanceof ExpressionListContext || ctx instanceof EnhancedForControlContext) return "Missing ')' at '['";
  if (ctx instanceof ArrayInitializerContext) return "Missing '}' at '['";
  if (ctx instanceof FieldDeclarationContext) return "Expecting ';' but was: '['";
  if (ctx instanceof LocalVariableDeclarationContext || ctx instanceof ReturnStatementContext || ctx instanceof ThrowStatementContext || ctx instanceof ExpressionStatementContext) return "Missing ';' at '['";
  return undefined;
}

export function readArrayCreators(parser: ApexParser, unworded?: string): Refusal[] {
  const stream = parser.getTokenStream() as unknown as { fill(): void; tokens: Token[] };
  stream.fill();
  const tokens = stream.tokens.filter((t) => t.channel === 0);
  const refusals: Refusal[] = [];
  let sizedSomewhere = false;

  tokens.forEach((t, i) => {
    if (t.type !== ApexLexer.NEW) return;
    const first = bracketAfterTypeName(tokens, i + 1);
    if (first === undefined) return;
    const second = closing(tokens, first) + 1;
    if (tokens[second]?.type !== ApexLexer.LBRACK) return;
    if (tokens[first - 1]!.type === ApexLexer.GT) return refusals.push(at(tokens[first]!, "Unexpected token '['."));

    let after = second;
    while (tokens[after]?.type === ApexLexer.LBRACK && tokens[after + 1]?.type === ApexLexer.RBRACK) after += 2;
    const sized = second !== first + 2;
    if (!sized) {
      const next = tokens[after];
      if (next?.type === ApexLexer.LBRACK) return refusals.push(at(tokens[after + 1]!, `Extra ']', at '${tokens[after + 1]!.text}'.`));
      if (next?.type !== ApexLexer.LBRACE) {
        if (next && WITHOUT_BRACES[next.text]) refusals.push(at(next, WITHOUT_BRACES[next.text]!));
        return;
      }
      refusals.push(...initializerRefusals(tokens, after));
    }
    if (after === second) return;
    const emptyBraces = sized && tokens[after]?.type === ApexLexer.LBRACE && tokens[after + 1]?.type === ApexLexer.RBRACE;
    for (let k = second; k < after + (emptyBraces ? 2 : 0); k++) tokens[k]!.channel = 1;
    sizedSomewhere ||= sized;
    creators.set(tokens[first]!, { depth: (after - second) / 2, sized: sized ? tokens[second] : undefined });
  });
  if (unworded && (refusals.length || sizedSomewhere)) throw new NotImplementedError(`an array of arrays refused in ${unworded}`);
  return refusals;
}

function initializerRefusals(tokens: Token[], open: number): Refusal[] {
  let depth = 0;
  for (let i = open; i < tokens.length; i++) {
    const { type } = tokens[i]!;
    const previous = tokens[i - 1]!.type;
    if (type === ApexLexer.LBRACE) {
      if (depth === 1 && (previous === ApexLexer.LBRACE || previous === ApexLexer.COMMA)) return [at(tokens[i]!, "Expecting '}' but was: '{'")];
      depth++;
    } else if (type === ApexLexer.RBRACE) {
      if (depth === 1 && previous === ApexLexer.COMMA) return [at(tokens[i]!, "Unexpected token '}'.")];
      if (--depth === 0) return [];
    }
  }
  return [];
}

function bracketAfterTypeName(tokens: Token[], from: number): number | undefined {
  let i = from;
  while (tokens[i + 1]?.type === ApexLexer.DOT) i += 2;
  i++;
  if (tokens[i]?.type === ApexLexer.LT) {
    for (let depth = 0; i < tokens.length; ) {
      const type = tokens[i++]!.type;
      if (type === ApexLexer.LT) depth++;
      else if (type === ApexLexer.GT && --depth === 0) break;
    }
  }
  return tokens[i]?.type === ApexLexer.LBRACK ? i : undefined;
}

function closing(tokens: Token[], open: number): number {
  let depth = 0;
  for (let i = open; i < tokens.length; i++) {
    if (tokens[i]!.type === ApexLexer.LBRACK) depth++;
    else if (tokens[i]!.type === ApexLexer.RBRACK && --depth === 0) return i;
  }
  return tokens.length;
}
