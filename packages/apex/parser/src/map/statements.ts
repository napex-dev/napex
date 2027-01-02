// Mapper: statements — blocks, local variables, switch.

import { feature } from '@napex/apex-model';
import {
  BlockContext,
  SwitchStatementContext,
  UpsertStatementContext,
  WhenLiteralContext,
  FieldDeclarationContext,
  LocalVariableDeclarationContext,
  StatementContext,
  TypeRefContext,
  VariableDeclaratorsContext,
} from '@apexdevtools/apex-parser';
import type { ParserRuleContext } from 'antlr4';
import type * as A from '../ast.ts';
import { Mapper } from './mapper.ts';
import { apexString } from './string-escapes.ts';
import { mapTypeRef } from './type-ref.ts';
import { mapExpr } from './expressions.ts';
import { writtenModifiers } from './declarations.ts';

export function mapBlock(mp: Mapper, ctx: BlockContext): A.Block {
  return { kind: 'Block', stmts: ctx.statement_list().map((s) => mapStmt(mp, s)), loc: mp.loc(ctx) };
}

export function mapFieldAsLocal(mp: Mapper, ctx: FieldDeclarationContext): A.LocalVarDecl {
  return mapLocalVar(mp, ctx.typeRef(), ctx.variableDeclarators(), ctx);
}

function mapLocalVarDecl(mp: Mapper, ctx: LocalVariableDeclarationContext, inFor = false): A.LocalVarDecl {
  return { ...mapLocalVar(mp, ctx.typeRef(), ctx.variableDeclarators(), ctx, inFor), ...writtenModifiers(mp, ctx.modifier_list()) };
}

function mapLocalVar(mp: Mapper, type: TypeRefContext, decls: VariableDeclaratorsContext, ctx: ParserRuleContext, inFor = false): A.LocalVarDecl {
  return {
    kind: 'LocalVar',
    type: mapTypeRef(mp, type),
    decls: decls.variableDeclarator_list().map((d, i) => {
      const init = d.expression();
      const name = mp.declared(d.id(), inFor ? undefined : { kind: 'local', initialized: !!init, first: i === 0 }, type);
      return { name, init: init ? mapExpr(mp, init) : null, loc: mp.loc(d) };
    }),
    loc: mp.loc(ctx),
  };
}

export function mapStmt(mp: Mapper, ctx: StatementContext): A.Stmt {
  const loc = mp.loc(ctx);
  const block = ctx.block();
  if (block) return mapBlock(mp, block);

  const lv = ctx.localVariableDeclarationStatement();
  if (lv) return mapLocalVarDecl(mp, lv.localVariableDeclaration());

  const es = ctx.expressionStatement();
  if (es) return { kind: 'ExprStmt', expr: mapExpr(mp, es.expression()), loc };

  const ifs = ctx.ifStatement();
  if (ifs) {
    const branches = ifs.statement_list();
    return {
      kind: 'If',
      cond: mapExpr(mp, ifs.parExpression().expression()),
      then: mapStmt(mp, branches[0]!),
      else: branches[1] ? mapStmt(mp, branches[1]) : null,
      loc,
    };
  }

  const ws = ctx.whileStatement();
  if (ws) {
    const body = ws.statement();
    return {
      kind: 'While',
      cond: mapExpr(mp, ws.parExpression().expression()),
      body: body ? mapStmt(mp, body) : { kind: 'Block', stmts: [], loc },
      loc,
    };
  }

  const dw = ctx.doWhileStatement();
  if (dw) return { kind: 'DoWhile', cond: mapExpr(mp, dw.parExpression().expression()), body: mapBlock(mp, dw.block()), loc };

  const fs = ctx.forStatement();
  if (fs) {
    const control = fs.forControl();
    const each = control.enhancedForControl();
    if (each) {
      const body = fs.statement();
      return {
        kind: 'ForEach',
        type: mapTypeRef(mp, each.typeRef()),
        name: mp.declared(each.id(), undefined, each.typeRef()),
        iterable: mapExpr(mp, each.expression()),
        body: body ? mapStmt(mp, body) : { kind: 'Block', stmts: [], loc },
        nameLine: mp.pos(each.id()).line,
        loc,
      };
    }
    const init = control.forInit();
    const lvd = init?.localVariableDeclaration();
    const cond = control.expression();
    const body = fs.statement();
    return {
      kind: 'For',
      init: lvd ? mapLocalVarDecl(mp, lvd, true) : init ? init.expressionList().expression_list().map((e) => mapExpr(mp, e)) : null,
      cond: cond ? mapExpr(mp, cond) : null,
      update: control.forUpdate()?.expressionList().expression_list().map((e) => mapExpr(mp, e)) ?? [],
      body: body ? mapStmt(mp, body) : { kind: 'Block', stmts: [], loc },
      loc,
    };
  }

  const rs = ctx.returnStatement();
  if (rs) {
    const value = rs.expression();
    return { kind: 'Return', value: value ? mapExpr(mp, value) : null, loc };
  }

  if (ctx.breakStatement()) return { kind: 'Break', loc };
  if (ctx.continueStatement()) return { kind: 'Continue', loc };

  const ts = ctx.tryStatement();
  if (ts) {
    return {
      kind: 'Try',
      body: mapBlock(mp, ts.block()),
      catches: ts.catchClause_list().map((c) => ({
        type: { name: c.qualifiedName().getText(), args: [], loc: mp.loc(c.qualifiedName()) },
        name: mp.declared(c.id()),
        body: mapBlock(mp, c.block()),
        loc: mp.loc(c),
      })),
      finally: ts.finallyBlock() ? mapBlock(mp, ts.finallyBlock().block()) : null,
      loc,
    };
  }
  const th = ctx.throwStatement();
  if (th) return { kind: 'Throw', value: mapExpr(mp, th.expression()), loc };
  const sw = ctx.switchStatement();
  if (sw) return mapSwitchStmt(mp, sw);
  const dml = ctx.insertStatement() ?? ctx.updateStatement() ?? ctx.deleteStatement() ?? ctx.upsertStatement() ?? ctx.undeleteStatement();
  if (dml) {
    const op = dml.getChild(0)!.getText().toLowerCase() as A.DmlStmt['op'];
    const level = dml.accessLevel()?.getChild(1)?.getText().toLowerCase() as A.DmlStmt['access'];
    const field = dml instanceof UpsertStatementContext ? dml.qualifiedName()?.getText() : undefined;
    return { kind: 'Dml', op, value: mapExpr(mp, dml.expression()), ...(field ? { field } : {}), ...(level ? { access: level } : {}), loc };
  }
  const merge = ctx.mergeStatement();
  if (merge) {
    const [master, others] = merge.expression_list();
    return { kind: 'Dml', op: 'merge', value: mapExpr(mp, master!), others: mapExpr(mp, others!), loc };
  }
  const runAs = ctx.runAsStatement();
  if (runAs) return { kind: 'RunAs', args: runAs.expressionList()?.expression_list().map((e) => mapExpr(mp, e)) ?? [], body: mapBlock(mp, runAs.block()), loc };
  return mp.unsupported(feature`unknown statement`, ctx);
}

function mapSwitchStmt(mp: Mapper, ctx: SwitchStatementContext): A.SwitchStmt | A.Unsupported {
  const whens: A.WhenClause[] = [];
  let otherwise: A.Block | null = null;
  for (const w of ctx.whenControl_list()) {
    const value = w.whenValue();
    if (value.ELSE()) {
      otherwise = mapBlock(mp, w.block());
      continue;
    }
    if (value.typeRef()) {
      whens.push({ values: [], typed: { type: mapTypeRef(mp, value.typeRef()), name: value.id().getText(), nameLine: mp.pos(value.id()).line }, body: mapBlock(mp, w.block()), loc: mp.loc(w) });
      continue;
    }
    const values = value.whenLiteral_list().map((l) => mapWhenLiteral(mp, l));
    const gap = values.find((v): v is A.Unsupported => v.kind === 'Unsupported');
    if (gap) return gap;
    whens.push({ values: values as A.WhenValue[], body: mapBlock(mp, w.block()), loc: mp.loc(w) });
  }
  return { kind: 'Switch', value: mapExpr(mp, ctx.expression()), whens, else: otherwise, loc: mp.loc(ctx) };
}

function mapWhenLiteral(mp: Mapper, ctx: WhenLiteralContext): A.WhenValue | A.Unsupported {
  const loc = mp.loc(ctx);
  if (ctx.whenLiteral()) return mapWhenLiteral(mp, ctx.whenLiteral());
  if (ctx.NULL()) return { kind: 'Literal', literal: { kind: 'Literal', type: 'Null', value: null, loc } };
  const negative = ctx.SUB_list().length % 2 === 1 ? '-' : '';
  if (ctx.IntegerLiteral()) return { kind: 'Literal', literal: { kind: 'Literal', type: 'Integer', value: negative + ctx.IntegerLiteral().getText(), loc } };
  if (ctx.LongLiteral()) return { kind: 'Literal', literal: { kind: 'Literal', type: 'Long', value: negative + ctx.LongLiteral().getText().slice(0, -1), loc } };
  if (ctx.StringLiteral()) return { kind: 'Literal', literal: { kind: 'Literal', type: 'String', value: apexString(mp, ctx.StringLiteral().getText().slice(1, -1), ctx), loc } };
  const name = ctx.qualifiedName();
  if (name && !name.getText().includes('.')) return { kind: 'Enum', name: name.getText(), loc };
  return mp.unsupported(feature`when value '${ctx.getText()}'`, ctx);
}
