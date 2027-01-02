// Mapper: expressions — operators, `new`, arguments, literals.

import { feature, safeToShow } from '@napex/apex-model';
import {
  SoqlPrimaryContext,
  SoslPrimaryContext,
  Arth1ExpressionContext,
  ArrayExpressionContext,
  Arth2ExpressionContext,
  AssignExpressionContext,
  SuperPrimaryContext,
  CreatorContext,
  NewExpressionContext,
  ThisPrimaryContext,
  CastExpressionContext,
  BitAndExpressionContext,
  BitExpressionContext,
  BitNotExpressionContext,
  BitOrExpressionContext,
  CmpExpressionContext,
  CoalExpressionContext,
  InstanceOfExpressionContext,
  TypeRefPrimaryContext,
  VoidPrimaryContext,
  CondExpressionContext,
  DotExpressionContext,
  EqualityExpressionContext,
  ExpressionContext,
  IdPrimaryContext,
  LiteralContext,
  LiteralPrimaryContext,
  LogAndExpressionContext,
  LogOrExpressionContext,
  MethodCallExpressionContext,
  NegExpressionContext,
  PostOpExpressionContext,
  PreOpExpressionContext,
  PrimaryExpressionContext,
  SubExpressionContext,
} from '@apexdevtools/apex-parser';
import type { ParserRuleContext } from 'antlr4';
import * as A from '../ast.ts';
import { Mapper, listOf } from './mapper.ts';
import { apexString } from './string-escapes.ts';
import { arrayDepth } from './array-creator.ts';
import { mapTypeRef } from './type-ref.ts';
import { textBlockLines } from './text-block.ts';
import { mapSoql } from './soql.ts';
import { mapSosl } from './sosl.ts';

function spaceBeforeDot(target: ParserRuleContext): boolean {
  const next = target.stop!.stop + 1;
  return !/^[.?]/.test(target.start.getInputStream()!.getText(next, next));
}

export function mapExpr(mp: Mapper, ctx: ExpressionContext): A.Expr {
  const loc = mp.loc(ctx);

  if (ctx instanceof PrimaryExpressionContext) {
    const p = ctx.primary();
    if (p instanceof LiteralPrimaryContext) return mapLiteral(mp, p.literal());
    if (p instanceof IdPrimaryContext) return { kind: 'Name', name: p.id().getText(), loc };
    if (p instanceof ThisPrimaryContext) return { kind: 'This', loc };
    if (p instanceof SuperPrimaryContext) return { kind: 'Super', loc };
    if (p instanceof TypeRefPrimaryContext) return { kind: 'TypeLiteral', type: mapTypeRef(mp, p.typeRef()), loc };
    if (p instanceof SoqlPrimaryContext) return mapSoql(mp, p.soqlLiteral().query(), loc);
    if (p instanceof SoslPrimaryContext) return mapSosl(mp, p.soslLiteral(), loc);
    if (p instanceof VoidPrimaryContext) return { kind: 'TypeLiteral', type: { name: 'void', args: [], loc }, loc };
    return mp.unsupported(feature`expression '${p.getText()}'`, ctx);
  }

  if (ctx instanceof SubExpressionContext) return mapExpr(mp, ctx.expression());

  if (ctx instanceof MethodCallExpressionContext) {
    const call = ctx.methodCall();
    if (call.THIS() || call.SUPER()) return { kind: 'CtorCall', which: call.THIS() ? 'this' : 'super', args: mapArgs(mp, call.expressionList()), loc };
    return { kind: 'Call', target: null, name: call.id().getText(), args: mapArgs(mp, call.expressionList()), safe: false, nameLine: mp.pos(call.id()).line, loc };
  }

  if (ctx instanceof DotExpressionContext) {
    const target = mapExpr(mp, ctx.expression());
    const safe = !!ctx.QUESTIONDOT();
    const call = ctx.dotMethodCall();
    const split = spaceBeforeDot(ctx.expression()) ? { split: true } : undefined;
    if (call) return { kind: 'Call', target, name: call.anyId().getText(), args: mapArgs(mp, call.expressionList()), safe, nameLine: mp.pos(call.anyId()).line, loc, ...split };
    return { kind: 'Dot', target, name: ctx.anyId().getText(), safe, nameLine: mp.pos(ctx.anyId()).line, loc, ...split };
  }

  if (ctx instanceof Arth1ExpressionContext) return mapBinary(mp, ctx, ctx.MUL() ? '*' : '/');
  if (ctx instanceof Arth2ExpressionContext) return mapBinary(mp, ctx, ctx.ADD() ? '+' : '-');

  if (ctx instanceof CmpExpressionContext) {
    const lt = !!ctx.LT();
    const eq = !!ctx.ASSIGN();
    return mapBinary(mp, ctx, lt ? (eq ? '<=' : '<') : eq ? '>=' : '>');
  }

  if (ctx instanceof EqualityExpressionContext) {
    if (ctx.TRIPLEEQUAL()) return mapBinary(mp, ctx, '===');
    if (ctx.TRIPLENOTEQUAL()) return mapBinary(mp, ctx, '!==');
    if (ctx.EQUAL()) return mapBinary(mp, ctx, '==');
    return mapBinary(mp, ctx, '!=');
  }

  if (ctx instanceof BitAndExpressionContext) return mapBinary(mp, ctx, '&');
  if (ctx instanceof BitOrExpressionContext) return mapBinary(mp, ctx, '|');
  if (ctx instanceof BitNotExpressionContext) return mapBinary(mp, ctx, '^');
  if (ctx instanceof BitExpressionContext) return mapBinary(mp, ctx, ctx.LT_list().length ? '<<' : ctx.GT_list().length === 3 ? '>>>' : '>>');

  if (ctx instanceof LogAndExpressionContext) return mapBinary(mp, ctx, '&&');
  if (ctx instanceof LogOrExpressionContext) return mapBinary(mp, ctx, '||');

  if (ctx instanceof NegExpressionContext) {
    return { kind: 'Unary', op: ctx.TILDE() ? '~' : '!', operand: mapExpr(mp, ctx.expression()), loc };
  }

  if (ctx instanceof PreOpExpressionContext) {
    const operand = mapExpr(mp, ctx.expression());
    if (ctx.INC() || ctx.DEC()) return { kind: 'Update', op: ctx.INC() ? '++' : '--', prefix: true, target: operand, opLine: loc.line, loc };
    return { kind: 'Unary', op: ctx.SUB() ? '-' : '+', operand, loc };
  }

  if (ctx instanceof PostOpExpressionContext) {
    return { kind: 'Update', op: ctx.INC() ? '++' : '--', prefix: false, target: mapExpr(mp, ctx.expression()), opLine: (ctx.INC() ?? ctx.DEC())!.symbol.line, loc };
  }

  if (ctx instanceof AssignExpressionContext) {
    const op = mapAssignOp(ctx);
    const [target, value] = ctx.expression_list();
    return { kind: 'Assign', op, target: mapExpr(mp, target!), value: mapExpr(mp, value!), loc };
  }

  if (ctx instanceof CondExpressionContext) {
    const [c, t, e] = ctx.expression_list();
    return { kind: 'Conditional', cond: mapExpr(mp, c!), then: mapExpr(mp, t!), else: mapExpr(mp, e!), loc };
  }

  if (ctx instanceof NewExpressionContext) return mapNewExpr(mp, ctx.creator(), ctx);

  if (ctx instanceof CastExpressionContext) return { kind: 'Cast', type: mapTypeRef(mp, ctx.typeRef()), value: mapExpr(mp, ctx.expression()), loc };
  if (ctx instanceof InstanceOfExpressionContext) return { kind: 'InstanceOf', value: mapExpr(mp, ctx.expression()), type: mapTypeRef(mp, ctx.typeRef()), loc };
  if (ctx instanceof CoalExpressionContext) return mapBinary(mp, ctx, '??');

  if (ctx instanceof ArrayExpressionContext) {
    const [target, index] = ctx.expression_list();
    return { kind: 'Index', target: mapExpr(mp, target!), index: mapExpr(mp, index!), loc };
  }

  const name = ctx.constructor.name.replace(/ExpressionContext$/, '');
  return mp.unsupported(feature`${safeToShow(name)} expression`, ctx);
}

function mapAssignOp(ctx: AssignExpressionContext): A.AssignOp {
  if (ctx.ADD_ASSIGN()) return '+=';
  if (ctx.SUB_ASSIGN()) return '-=';
  if (ctx.MUL_ASSIGN()) return '*=';
  if (ctx.DIV_ASSIGN()) return '/=';
  const bitwise: Record<A.BitwiseOp, boolean> = {
    '&': !!ctx.AND_ASSIGN(),
    '|': !!ctx.OR_ASSIGN(),
    '^': !!ctx.XOR_ASSIGN(),
    '<<': !!ctx.LSHIFT_ASSIGN(),
    '>>': !!ctx.RSHIFT_ASSIGN(),
    '>>>': !!ctx.URSHIFT_ASSIGN(),
  };
  for (const op of A.BITWISE_OPS) if (bitwise[op]) return `${op}=`;
  return '=';
}

function mapNewExpr(mp: Mapper, creator: CreatorContext, ctx: ParserRuleContext): A.Expr {
  const pairs = creator.createdName().idCreatedNamePair_list();
  const last = pairs[pairs.length - 1]!;
  const typeArgs = last.typeList();
  const named: A.TypeRef = {
    name: pairs.map((p) => p.anyId().getText()).join('.'),
    args: typeArgs ? typeArgs.typeRef_list().map((t) => mapTypeRef(mp, t)) : [],
    loc: mp.loc(creator),
  };
  const loc = mp.loc(ctx);
  const base = { kind: 'New' as const, type: named, args: [] as A.Expr[], init: null, loc };

  const rest = creator.classCreatorRest();
  if (rest) return { ...base, args: mapArgs(mp, rest.arguments().expressionList()) };
  if (creator.noRest()) return { ...base, init: { kind: 'Elements', values: [] } };
  const set = creator.setCreatorRest();
  if (set) return { ...base, init: { kind: 'Elements', values: mapArgs(mp, set) } };
  const map = creator.mapCreatorRest();
  if (map) {
    const entries = map.mapCreatorRestPair_list().map((p) => {
      const [key, value] = p.expression_list();
      return { key: mapExpr(mp, key!), value: mapExpr(mp, value!) };
    });
    return { ...base, init: { kind: 'Pairs', pairs: entries } };
  }
  const array = creator.arrayCreatorRest();
  if (array) {
    let type = listOf(named, named.loc);
    for (let i = arrayDepth(mp, array); i > 0; i--) type = listOf(type, named.loc);
    const size = array.expression();
    if (size) return { ...base, type, init: { kind: 'Size', size: mapExpr(mp, size) } };
    return { ...base, type, init: { kind: 'Elements', values: mapArgs(mp, array.arrayInitializer()) } };
  }
  return mp.unsupported(feature`collection or array creator`, ctx);
}

function mapBinary(mp: Mapper, ctx: ExpressionContext & { expression_list(): ExpressionContext[] }, op: A.BinaryOp): A.BinaryExpr {
  const [l, r] = ctx.expression_list();
  return { kind: 'Binary', op, left: mapExpr(mp, l!), right: mapExpr(mp, r!), loc: mp.loc(ctx) };
}

function mapArgs(mp: Mapper, list: { expression_list(): ExpressionContext[] } | null | undefined): A.Expr[] {
  return list ? list.expression_list().map((e) => mapExpr(mp, e)) : [];
}

function mapLiteral(mp: Mapper, ctx: LiteralContext): A.Literal | A.Unsupported {
  const loc = mp.loc(ctx);
  const text = ctx.getText();
  if (ctx.IntegerLiteral()) return { kind: 'Literal', type: 'Integer', value: text, loc };
  if (ctx.LongLiteral()) return { kind: 'Literal', type: 'Long', value: text.slice(0, -1), loc };
  if (ctx.NumberLiteral()) {
    if (/[dD]$/.test(text)) return { kind: 'Literal', type: 'Double', value: text.slice(0, -1), loc };
    return { kind: 'Literal', type: 'Decimal', value: text, loc };
  }
  if (ctx.StringLiteral()) return { kind: 'Literal', type: 'String', value: apexString(mp, text.slice(1, -1), ctx), loc };
  if (ctx.BooleanLiteral()) return { kind: 'Literal', type: 'Boolean', value: text.toLowerCase() === 'true', loc };
  if (ctx.NULL()) return { kind: 'Literal', type: 'Null', value: null, loc };
  if (ctx.MultilineStringLiteral()) return { kind: 'Literal', type: 'String', value: apexString(mp, textBlockLines(text), ctx), loc };
  return mp.unsupported(feature`literal`, ctx);
}
