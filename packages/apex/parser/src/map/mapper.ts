// What every mapping step shares: locations, what is unsupported, the grammar's small tables.
import type { Feature } from '@napex/apex-model';
import type { AnonymousMemberDeclarationContext, MemberDeclarationContext, ModifierContext, SoqlFunctionContext, StatementContext, TriggerMemberDeclarationContext } from '@apexdevtools/apex-parser';
import type { ParserRuleContext } from 'antlr4';
import type { AggregateFn } from '@napex/apex-model';
import type * as A from '../ast.ts';
import { reservedRefusal, type NamePlace, type WrittenType } from './reserved-names.ts';

export type MemberLike = MemberDeclarationContext | AnonymousMemberDeclarationContext;

export interface BlockMember {
  statement: StatementContext | null;
  decl: (AnonymousMemberDeclarationContext | TriggerMemberDeclarationContext) | null;
  modifiers: ModifierContext[];
}

export class Mapper {
  private readonly file: string;

  readonly refusals: { line: number; col: number; message: string; org: true }[] = [];
  readonly restored = new Set<string>();

  private readonly reservedWords: ReadonlyMap<string, string> | undefined;

  readonly unworded: string | undefined;

  constructor(file: string, reservedWords?: ReadonlyMap<string, string>, unworded?: string) {
    this.unworded = unworded;
    this.file = file;
    this.reservedWords = reservedWords;
  }

  declared(id: ParserRuleContext, place: NamePlace = { kind: 'name' }, type?: ParserRuleContext): string {
    const { line, col } = this.pos(id);
    const key = `${line}:${col}`;
    const original = this.reservedWords?.get(key);
    if (original !== undefined) this.restored.add(key);
    const name = original ?? id.getText();
    const message = reservedRefusal(name, place, writtenType(type));
    if (message) this.refusals.push({ line, col, message, org: true });
    return name;
  }

  refuse(message: string, ctx: ParserRuleContext) {
    this.refusals.push({ ...this.pos(ctx), message, org: true });
  }

  refuseAt(message: string, at: { line: number; col: number }) {
    this.refusals.push({ ...at, message, org: true });
  }

  pos(ctx: ParserRuleContext) {
    return { line: ctx.start.line, col: ctx.start.column + 1 };
  }

  loc(ctx: ParserRuleContext): A.Loc {
    return { file: this.file, ...this.pos(ctx) };
  }

  unsupported({ text, general }: Feature, ctx: ParserRuleContext): A.Unsupported {
    return { kind: 'Unsupported', feature: text, general, loc: this.loc(ctx) };
  }
}

function writtenType(type: ParserRuleContext | undefined): WrittenType {
  const text = type?.getText() ?? '';
  const base = text.split(/[<[]/)[0]!;
  if (text.endsWith(']')) return { shape: 'array', base };
  return { shape: text.endsWith('>') ? 'generic' : 'plain', base };
}

export function listOf(element: A.TypeRef, loc: A.Loc): A.TypeRef {
  return { name: 'List', args: [element], loc };
}

export const AGGREGATE_IN_WHERE = 'an aggregate function in WHERE';

export function aggregateOf(f: SoqlFunctionContext): AggregateFn | undefined {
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
