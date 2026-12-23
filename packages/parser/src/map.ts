// Maps apex-parser's ANTLR parse tree to our AST (ast.ts).
// Anything we do not map yet becomes an `Unsupported` node, so it fails loudly
// when run instead of silently doing the wrong thing.

import {
  ApexErrorListener,
  SoqlFunctionContext,
  ApexParserFactory,
  AnonymousUnitContext,
  TriggerUnitContext,
  TriggerMemberDeclarationContext,
  MemberDeclarationContext,
  AnonymousMemberDeclarationContext,
  CompilationUnitContext,
  ModifierContext,
  StatementContext,
  PrimaryExpressionContext,
  SoslPrimaryContext,
} from '@apexdevtools/apex-parser';
import type { ParserRuleContext } from 'antlr4';
import type * as A from './ast.ts';
import { cached } from './cache.ts';
import { mapTypeDecl, mapUnit } from './map/declarations.ts';
import { mapSoql } from './map/soql.ts';
import { mapSosl } from './map/sosl.ts';
import { textBlockOpeningProblem } from './map/text-block.ts';
import { blankFromAs } from './map/from-as.ts';
export type MemberLike = MemberDeclarationContext | AnonymousMemberDeclarationContext;

export class ApexSyntaxError extends Error {
  readonly errors: { line: number; col: number; message: string; org?: true }[];
  readonly file: string;

  constructor(errors: { line: number; col: number; message: string; org?: true }[], file: string) {
    super(errors.map((e) => (e.org ? e.message : `${file}:${e.line}:${e.col} ${e.message}`)).join('\n'));
    this.errors = errors;
    this.file = file;
    this.name = 'ApexSyntaxError';
  }
}

class CollectingListener extends ApexErrorListener {
  errors: { line: number; col: number; message: string; org?: true }[] = [];
  /**
   * SOQL takes no `AS` before an alias: the grammar reads `AS` as the alias and trips on the name after it, where the
   * org refuses the `AS` itself (case soql/132). The org's text has no position.
   */
  override syntaxError(recognizer: Parameters<ApexErrorListener['syntaxError']>[0], offending: Parameters<ApexErrorListener['syntaxError']>[1], line: number, column: number, msg: string, e: Parameters<ApexErrorListener['syntaxError']>[5]): void {
    const stream = (recognizer as { _input?: { LT?(k: number): { text: string } | undefined } })._input;
    const before = typeof offending === 'object' ? stream?.LT?.(-1)?.text : undefined;
    if (/^extraneous input .* expecting 'from'$/i.test(msg) && before?.toUpperCase() === 'AS') {
      this.errors.push({ line, col: column + 1, message: `Expecting 'FROM' but was: '${before.toUpperCase()}'`, org: true });
      return;
    }
    super.syntaxError(recognizer, offending, line, column, msg, e);
  }
  readonly source: string;
  constructor(source: string) {
    super();
    this.source = source;
  }
  apexSyntaxError(line: number, column: number, msg: string): void {
    const opening = textBlockOpeningProblem(this.source.split('\n')[line - 1] ?? '');
    // One report per opening, however many errors the grammar finds after it.
    if (opening) {
      if (!this.errors.some((e) => e.org && e.message === opening)) this.errors.push({ line, col: column + 1, message: opening, org: true });
    } else this.errors.push({ line, col: column + 1, message: msg });
  }
}

function makeParser(source: string, file: string) {
  const listener = new CollectingListener(source);
  const { parser } = ApexParserFactory.createLexerAndParser(blankFromAs(source), listener);
  return {
    parser,
    check() {
      if (listener.errors.length) throw new ApexSyntaxError(listener.errors, file);
    },
  };
}

/** Parses a .cls file: one top-level class, interface or enum. */
export function parseTypeDecl(source: string, file = '<class>'): A.ClassDecl | A.Unsupported {
  return cached('type', source, file, () => parseTypeDeclUncached(source, file));
}

function parseTypeDeclUncached(source: string, file: string): A.ClassDecl | A.Unsupported {
  const { parser, check } = makeParser(source, file);
  const unit: CompilationUnitContext = parser.compilationUnit();
  check();
  const m = new Mapper(file);
  const td = unit.typeDeclaration();
  return mapTypeDecl(m, td, td.modifier_list()) ?? m.unsupported('top-level type', td);
}

/** Parses a .cls file containing one top-level class. */
export function parseClass(source: string, file = '<class>'): A.ClassDecl {
  const decl = parseTypeDecl(source, file);
  if (decl.kind === 'Unsupported') {
    throw new ApexSyntaxError([{ line: decl.loc.line, col: decl.loc.col, message: `not implemented: ${decl.feature}` }], file);
  }
  return decl;
}

/** Parses SOQL given as a string, as Database.query gets it. Text after the query is a syntax error. */
export function parseSoql(text: string, file = '<soql>'): A.SoqlExpr {
  const { parser, check } = makeParser(text, file);
  const q = parser.query();
  check();
  const rest = text.slice((q.stop?.stop ?? -1) + 1).trim();
  if (rest) throw new ApexSyntaxError([{ line: 1, col: text.length - rest.length + 1, message: `unexpected text after the query: ${rest}` }], file);
  return mapSoql(new Mapper(file), q, { file, line: 1, col: 1 });
}

/** Parses SOSL given as a string (Search.query), `FIND 'x' IN ALL FIELDS RETURNING Account(Name)`: as inline SOSL is. */
export function parseSosl(text: string, file = '<sosl>'): A.SoslExpr {
  const source = `[${text.trim()}]`;
  const { parser, check } = makeParser(source, file);
  const e = parser.expression();
  check();
  const primary = e instanceof PrimaryExpressionContext ? e.primary() : null;
  if (!(primary instanceof SoslPrimaryContext) || (e.stop?.stop ?? -1) + 1 !== source.length) {
    throw new ApexSyntaxError([{ line: 1, col: 1, message: `not a SOSL query: ${text}` }], file);
  }
  const sosl = mapSosl(new Mapper(file), primary.soslLiteral(), { file, line: 1, col: 1 });
  if (sosl.kind === 'Unsupported') throw new ApexSyntaxError([{ line: 1, col: 1, message: `not implemented: ${sosl.feature}` }], file);
  return sosl;
}

/** Parses anonymous Apex, as run by `sf apex run`. */
export function parseAnonymous(source: string, file = '<anonymous>'): A.AnonymousUnit {
  return cached('anonymous', source, file, () => parseAnonymousUncached(source, file));
}

function parseAnonymousUncached(source: string, file: string): A.AnonymousUnit {
  const { parser, check } = makeParser(source, file);
  const unit: AnonymousUnitContext = parser.anonymousUnit();
  check();
  const m = new Mapper(file);
  const members = unit.anonymousBlock().anonymousBlockMember_list().map((member) => ({
    statement: member.statement(),
    decl: member.anonymousMemberDeclaration(),
    modifiers: member.modifier_list(),
  }));
  return mapUnit(m, members, unit);
}

/** Parses a .trigger file: `trigger Name on SObject (events) { body }`. */
export function parseTrigger(source: string, file = '<trigger>'): A.TriggerDecl {
  return cached('trigger', source, file, () => parseTriggerUncached(source, file));
}

function parseTriggerUncached(source: string, file: string): A.TriggerDecl {
  const { parser, check } = makeParser(source, file);
  const unit: TriggerUnitContext = parser.triggerUnit();
  check();
  const m = new Mapper(file);
  const [name, sobject] = unit.id_list().map((id) => id.getText());
  const events = unit.triggerCase_list().map((c) => `${c.BEFORE() ? 'before' : 'after'} ${c.getChild(1)!.getText().toLowerCase()}` as A.TriggerEvent);
  const members = unit.triggerBlock().triggerBlockMember_list().map((member) => ({
    statement: member.statement(),
    decl: member.triggerMemberDeclaration(),
    modifiers: member.modifier_list(),
  }));
  return { kind: 'Trigger', name: name!, sobject: sobject!, events, unit: mapUnit(m, members, unit.triggerBlock()), loc: m.loc(unit) };
}

/** A member of an anonymous block or a trigger body: a statement, or a declaration. */
export interface BlockMember {
  statement: StatementContext | null;
  decl: (AnonymousMemberDeclarationContext | TriggerMemberDeclarationContext) | null;
  modifiers: ModifierContext[];
}

/**
 * Maps the ANTLR parse tree to the AST. The mapping lives in ./map/*.ts as
 * functions that take the mapper first (mapExpr, mapStmt, ...).
 */
export class Mapper {
  private readonly file: string;

  constructor(file: string) {
    this.file = file;
  }

  pos(ctx: ParserRuleContext) {
    return { line: ctx.start.line, col: ctx.start.column + 1 };
  }

  loc(ctx: ParserRuleContext): A.Loc {
    return { file: this.file, ...this.pos(ctx) };
  }

  unsupported(feature: string, ctx: ParserRuleContext): A.Unsupported {
    return { kind: 'Unsupported', feature, loc: this.loc(ctx) };
  }

  // ---------- Declarations ----------

  // ---------- Statements ----------

  // ---------- SOQL ----------

  // ---------- Expressions ----------

}

export function listOf(element: A.TypeRef, loc: A.Loc): A.TypeRef {
  return { name: 'List', args: [element], loc };
}

/** The feature name WHERE's mapping reports for an aggregate function, which `query` turns into aggregateInWhere. */
export const AGGREGATE_IN_WHERE = 'an aggregate function in WHERE';

/** The aggregate function of `SUM(Amount)`, `COUNT(Id)`..., or undefined for other functions and for `COUNT()`. */
export function aggregateOf(f: SoqlFunctionContext): A.SoqlAggregateFn | undefined {
  if (!f.fieldName()) return undefined;
  if (f.COUNT()) return 'count';
  if (f.COUNT_DISTINCT()) return 'count_distinct';
  if (f.SUM()) return 'sum';
  if (f.AVG()) return 'avg';
  if (f.MIN()) return 'min';
  if (f.MAX()) return 'max';
  if (f.GROUPING()) return 'grouping';
  return undefined;
}

const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', "'": "'", '"': '"', '\\': '\\' };

export function unescapeString(raw: string): string {
  return raw.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e: string) =>
    e.length === 5 ? String.fromCharCode(parseInt(e.slice(1), 16)) : (ESCAPES[e] ?? e),
  );
}
