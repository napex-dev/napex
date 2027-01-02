// Mapper: apex-parser's parse tree to our AST (ast.ts); what is not mapped yet becomes `Unsupported` and fails loudly.
import { feature } from '@napex/apex-model';
import {
  ApexErrorListener,
  ApexParserFactory,
  AnonymousUnitContext,
  TriggerUnitContext,
  CompilationUnitContext,
  type ApexParser,
  PrimaryExpressionContext,
  SoslPrimaryContext,
} from '@apexdevtools/apex-parser';
import type * as A from './ast.ts';
import { cached } from './cache.ts';
import { mapTypeDecl, mapUnit } from './map/declarations.ts';
import { Mapper } from './map/mapper.ts';
import { mapSoql } from './map/soql.ts';
import { mapSosl } from './map/sosl.ts';
import { textBlockOpeningProblem } from './map/text-block.ts';
import { blankFromAs } from './map/from-as.ts';
import { hideEscapes, showEscapes } from './map/string-escapes.ts';
import { parsedAroundReserved, reservedAt, type Token } from './map/reserved-names.ts';
import { nameCollectionReceivers } from './map/collection-receiver.ts';
import { readArrayCreators } from './map/array-creator.ts';
import { misplacedCall } from './map/misplaced-calls.ts';
import { readAnnotationLists } from './map/annotations.ts';

interface SyntaxProblem {
  line: number;
  col: number;
  message: string;
  org?: true;
  nestedIn?: 'select' | 'clause';
}

export class ApexSyntaxError extends Error {
  readonly errors: SyntaxProblem[];
  readonly file: string;

  constructor(errors: SyntaxProblem[], file: string) {
    const first = errors.find((e) => e.org) ?? errors[0]!;
    super(first.org ? first.message : `${file}:${first.line}:${first.col} ${first.message}`);
    this.errors = [first, ...errors.filter((e) => e !== first)];
    this.file = file;
    this.name = 'ApexSyntaxError';
  }
}

class CollectingListener extends ApexErrorListener {
  errors: SyntaxProblem[] = [];
  reserved: Token | undefined;
  override syntaxError(recognizer: Parameters<ApexErrorListener['syntaxError']>[0], offending: Parameters<ApexErrorListener['syntaxError']>[1], line: number, column: number, msg: string, e: Parameters<ApexErrorListener['syntaxError']>[5]): void {
    const stream = (recognizer as { _input?: { LT?(k: number): { text: string } | undefined } })._input;
    const before = typeof offending === 'object' ? stream?.LT?.(-1)?.text : undefined;
    if (/^extraneous input .* expecting 'from'$/i.test(msg) && before?.toUpperCase() === 'AS') {
      this.errors.push({ line, col: column + 1, message: `Expecting 'FROM' but was: '${before.toUpperCase()}'`, org: true });
      return;
    }
    const call = misplacedCall(recognizer, offending);
    if (call) {
      this.errors.push({ line, col: column + 1, org: true, ...call });
      return;
    }
    const found = typeof offending === 'object' ? (offending as { text?: string } | undefined)?.text : undefined;
    if (!this.errors.length) this.reserved = reservedAt(recognizer, offending);
    super.syntaxError(recognizer, offending, line, column, this.asWritten ? msg : shortened(msg, found), e);
  }
  readonly source: string;
  readonly asWritten: boolean;
  constructor(source: string, asWritten: boolean) {
    super();
    this.source = source;
    this.asWritten = asWritten;
  }
  apexSyntaxError(line: number, column: number, msg: string): void {
    const opening = textBlockOpeningProblem(this.source.split('\n')[line - 1] ?? '');
    if (opening) {
      if (!this.errors.some((e) => e.org && e.message === opening)) this.errors.push({ line, col: column + 1, message: opening, org: true });
    } else this.errors.push({ line, col: column + 1, message: msg });
  }
}

function shortened(msg: string, found: string | undefined): string {
  if (!found || !/^(mismatched input|extraneous input|no viable alternative|missing \{)/.test(msg)) return msg.split('\n')[0]!;
  return `unexpected ${found === '<EOF>' ? 'end of file' : `'${found}'`}.`;
}

function makeParser(source: string, file: string, { asWritten = false, unworded }: { asWritten?: boolean; unworded?: string } = {}) {
  const listener = new CollectingListener(source, asWritten);
  const read = blankFromAs(source);
  const shown = hideEscapes(read);
  const { lexer, parser } = ApexParserFactory.createLexerAndParser(shown, listener);
  if (shown !== read) showEscapes(lexer, read);
  nameCollectionReceivers(parser);
  readAnnotationLists(parser);
  listener.errors.push(...readArrayCreators(parser, unworded));
  return {
    parser,
    listener,
    check() {
      if (listener.errors.length) throw new ApexSyntaxError(listener.errors, file);
    },
  };
}

export function parseTypeDecl(source: string, file = '<class>'): A.ClassDecl | A.Unsupported {
  return cached('type', source, file, () => parseTypeDeclUncached(source, file));
}

function parseTypeDeclUncached(source: string, file: string): A.ClassDecl | A.Unsupported {
  return namedUnit(source, file, (parser) => parser.compilationUnit(), (m, unit: CompilationUnitContext) => {
    const td = unit.typeDeclaration();
    return mapTypeDecl(m, td, td.modifier_list()) ?? m.unsupported(feature`top-level type`, td);
  });
}

function namedUnit<U, R>(source: string, file: string, read: (parser: ApexParser) => U, map: (m: Mapper, unit: U) => R, unworded?: string): R {
  const { parsed, words, confirm } = parsedAroundReserved(source, (text) => {
    const made = makeParser(text, file, { unworded });
    return { ...made, unit: read(made.parser) };
  });
  const m = new Mapper(file, words, unworded);
  return unlessRefused(m, file, () => {
    const mapped = map(m, parsed.unit);
    confirm(m.restored);
    return mapped;
  });
}

function unlessRefused<R>(m: Mapper, file: string, map: (m: Mapper) => R): R {
  const mapped = map(m);
  if (m.refusals.length) throw new ApexSyntaxError(m.refusals.sort((a, b) => a.line - b.line || a.col - b.col), file);
  return mapped;
}

export function parseClass(source: string, file = '<class>'): A.ClassDecl {
  const decl = parseTypeDecl(source, file);
  if (decl.kind === 'Unsupported') {
    throw new ApexSyntaxError([{ line: decl.loc.line, col: decl.loc.col, message: `not implemented: ${decl.feature}` }], file);
  }
  return decl;
}

export function parseSoql(text: string, file = '<soql>'): A.SoqlExpr {
  const { parser, check } = makeParser(text, file, { asWritten: true });
  const q = parser.query();
  check();
  const rest = text.slice((q.stop?.stop ?? -1) + 1).trim();
  if (rest) throw new ApexSyntaxError([{ line: 1, col: text.length - rest.length + 1, message: `unexpected text after the query: ${rest}` }], file);
  return unlessRefused(new Mapper(file), file, (m) => mapSoql(m, q, { file, line: 1, col: 1 }));
}

export function parseSosl(text: string, file = '<sosl>'): A.SoslExpr {
  const source = `[${text.trim()}]`;
  const { parser, check } = makeParser(source, file, { asWritten: true });
  const e = parser.expression();
  check();
  const primary = e instanceof PrimaryExpressionContext ? e.primary() : null;
  if (!(primary instanceof SoslPrimaryContext) || (e.stop?.stop ?? -1) + 1 !== source.length) {
    throw new ApexSyntaxError([{ line: 1, col: 1, message: `not a SOSL query: ${text}` }], file);
  }
  const sosl = unlessRefused(new Mapper(file), file, (m) => mapSosl(m, primary.soslLiteral(), { file, line: 1, col: 1 }));
  if (sosl.kind === 'Unsupported') throw new ApexSyntaxError([{ line: 1, col: 1, message: `not implemented: ${sosl.feature}` }], file);
  return sosl;
}

export function parseAnonymous(source: string, file = '<anonymous>'): A.AnonymousUnit {
  return cached('anonymous', source, file, () => parseAnonymousUncached(source, file));
}

function parseAnonymousUncached(source: string, file: string): A.AnonymousUnit {
  return namedUnit(source, file, (parser) => parser.anonymousUnit(), (m, unit: AnonymousUnitContext) => {
    const members = unit.anonymousBlock().anonymousBlockMember_list().map((member) => ({
      statement: member.statement(),
      decl: member.anonymousMemberDeclaration(),
      modifiers: member.modifier_list(),
    }));
    return mapUnit(m, members, unit);
  }, 'anonymous Apex');
}

export function parseTrigger(source: string, file = '<trigger>'): A.TriggerDecl {
  return cached('trigger', source, file, () => parseTriggerUncached(source, file));
}

function parseTriggerUncached(source: string, file: string): A.TriggerDecl {
  return namedUnit(source, file, (parser) => parser.triggerUnit(), (m, unit: TriggerUnitContext) => {
    const [name, sobject] = unit.id_list().map((id) => id.getText());
    const events = unit.triggerCase_list().map((c) => `${c.BEFORE() ? 'before' : 'after'} ${c.getChild(1)!.getText().toLowerCase()}` as A.TriggerEvent);
    const members = unit.triggerBlock().triggerBlockMember_list().map((member) => ({
      statement: member.statement(),
      decl: member.triggerMemberDeclaration(),
      modifiers: member.modifier_list(),
    }));
    return { kind: 'Trigger', name: name!, sobject: sobject!, events, unit: mapUnit(m, members, unit.triggerBlock()), loc: m.loc(unit) };
  }, 'a trigger');
}
