// Our own Apex AST: nothing outside this package sees apex-parser's parse tree, so the parser can be swapped.

import type { AggregateFn, QueryOp, SourceLoc } from '@napex/apex-model';
import type { SoslClause, SoslScope, TriggerEvent } from '@napex/apex-model';

export type { SoslClause, SoslScope, TriggerEvent };

export type Loc = SourceLoc;

export interface TypeRef {
  name: string;
  args: TypeRef[];
  loc: Loc;
}

export type ListFlaw =
  | { at: 'start'; token: string }
  | { at: 'name'; name: string; next: string }
  | { at: 'value'; token: string; next?: string }
  | { at: 'separator'; found: string; unnamed?: true };

export interface Annotation {
  name: string;
  params: Record<string, string>;
  values: { name: string; text: string }[];
  flaw?: ListFlaw;
  followedBy: string;
  loc: Loc;
}

export interface ClassDecl {
  kind: 'Class';
  typeKind: 'class' | 'interface' | 'enum';
  name: string;
  extends: TypeRef | null;
  implements: TypeRef[];
  enumConstants: { name: string; loc: Loc }[];
  modifiers: string[];
  annotations: Annotation[];
  fields: FieldDecl[];
  properties: PropertyDecl[];
  constructors: ConstructorDecl[];
  methods: MethodDecl[];
  initializers: Initializer[];
  classes: ClassDecl[];
  unsupported: Unsupported[];
  loc: Loc;
}

export interface FieldDecl {
  kind: 'Field';
  name: string;
  type: TypeRef;
  modifiers: string[];
  annotations: Annotation[];
  loc: Loc;
}

export interface PropertyDecl {
  kind: 'Property';
  name: string;
  type: TypeRef;
  modifiers: string[];
  annotations: Annotation[];
  getter: Accessor | null;
  setter: Accessor | null;
  nameLine: number;
  loc: Loc;
}

export interface Accessor {
  modifiers: string[];
  body: Block | null;
  loc: Loc;
}

export interface ConstructorDecl {
  kind: 'Constructor';
  name: string;
  modifiers: string[];
  annotations: Annotation[];
  params: Param[];
  body: Block;
  loc: Loc;
}

export type Initializer =
  | { kind: 'FieldInit'; static: boolean; name: string; value: Expr; loc: Loc }
  | { kind: 'InitBlock'; static: boolean; body: Block; loc: Loc };

export interface MethodDecl {
  kind: 'Method';
  name: string;
  modifiers: string[];
  annotations: Annotation[];
  returnType: TypeRef | null;
  params: Param[];
  body: Block | null;
  nameLine: number;
  loc: Loc;
}

export interface Param {
  name: string;
  type: TypeRef;
  modifiers?: string[];
  annotations?: Annotation[];
  loc: Loc;
}

export interface AnonymousUnit {
  kind: 'Anonymous';
  classes: ClassDecl[];
  methods: MethodDecl[];
  body: Block;
  loc: Loc;
}

export interface TriggerDecl {
  kind: 'Trigger';
  name: string;
  sobject: string;
  events: TriggerEvent[];
  unit: AnonymousUnit;
  loc: Loc;
}

export type Stmt =
  | Block
  | LocalVarDecl
  | ExprStmt
  | IfStmt
  | WhileStmt
  | DoWhileStmt
  | ForStmt
  | ForEachStmt
  | ReturnStmt
  | BreakStmt
  | ContinueStmt
  | TryStmt
  | ThrowStmt
  | DmlStmt
  | RunAsStmt
  | SwitchStmt
  | Unsupported;

export interface Block {
  kind: 'Block';
  stmts: Stmt[];
  loc: Loc;
}

export interface LocalVarDecl {
  kind: 'LocalVar';
  type: TypeRef;
  decls: { name: string; init: Expr | null; loc: Loc }[];
  modifiers?: string[];
  annotations?: Annotation[];
  loc: Loc;
}

interface ExprStmt {
  kind: 'ExprStmt';
  expr: Expr;
  loc: Loc;
}

export interface IfStmt {
  kind: 'If';
  cond: Expr;
  then: Stmt;
  else: Stmt | null;
  loc: Loc;
}

export interface WhileStmt {
  kind: 'While';
  cond: Expr;
  body: Stmt;
  loc: Loc;
}

export interface DoWhileStmt {
  kind: 'DoWhile';
  cond: Expr;
  body: Stmt;
  loc: Loc;
}

export interface ForStmt {
  kind: 'For';
  init: LocalVarDecl | Expr[] | null;
  cond: Expr | null;
  update: Expr[];
  body: Stmt;
  loc: Loc;
}

export interface ForEachStmt {
  kind: 'ForEach';
  type: TypeRef;
  name: string;
  iterable: Expr;
  body: Stmt;
  nameLine: number;
  loc: Loc;
}

export interface ReturnStmt {
  kind: 'Return';
  value: Expr | null;
  loc: Loc;
}

interface BreakStmt {
  kind: 'Break';
  loc: Loc;
}

interface ContinueStmt {
  kind: 'Continue';
  loc: Loc;
}

export interface TryStmt {
  kind: 'Try';
  body: Block;
  catches: CatchClause[];
  finally: Block | null;
  loc: Loc;
}

interface CatchClause {
  type: TypeRef;
  name: string;
  body: Block;
  loc: Loc;
}

export interface DmlStmt {
  kind: 'Dml';
  op: 'insert' | 'update' | 'upsert' | 'delete' | 'undelete' | 'merge';
  value: Expr;
  others?: Expr;
  field?: string;
  access?: 'user' | 'system';
  loc: Loc;
}

export interface RunAsStmt {
  kind: 'RunAs';
  args: Expr[];
  body: Block;
  loc: Loc;
}

export interface ThrowStmt {
  kind: 'Throw';
  value: Expr;
  loc: Loc;
}

export interface SwitchStmt {
  kind: 'Switch';
  value: Expr;
  whens: WhenClause[];
  else: Block | null;
  loc: Loc;
}

export interface WhenClause {
  values: WhenValue[];
  typed?: { type: TypeRef; name: string; nameLine: number };
  body: Block;
  loc: Loc;
}

export type WhenValue = { kind: 'Literal'; literal: Literal } | { kind: 'Enum'; name: string; loc: Loc };

export interface Unsupported {
  kind: 'Unsupported';
  feature: string;
  general: string;
  loc: Loc;
}

export type Expr =
  | Literal
  | NameExpr
  | DotExpr
  | CallExpr
  | BinaryExpr
  | UnaryExpr
  | UpdateExpr
  | AssignExpr
  | ConditionalExpr
  | ThisExpr
  | SuperExpr
  | NewExpr
  | IndexExpr
  | CtorCallExpr
  | CastExpr
  | InstanceOfExpr
  | TypeLiteral
  | SoqlExpr
  | SoslExpr
  | Unsupported;

export interface SoslExpr {
  kind: 'Sosl';
  find: Expr | null;
  scope: SoslScope | null;
  returning: SoslReturning[];
  clauses: SoslClause[];
  text?: string;
  lead?: string;
  limit?: SoqlValue;
  boundNames: { name: string; line: number }[];
  loc: Loc;
}

export interface SoslReturning {
  object: string;
  fields: string[];
  where?: string;
  orderBy?: string;
  limit?: string;
  offset?: string;
  query?: SoqlQuery;
}

export interface SoqlExpr {
  kind: 'Soql';
  query: SoqlQuery;
  text: string;
  lead?: string;
  loc: Loc;
}

export interface SoqlQuery {
  select: SoqlSelect[];
  from: string;
  fromCol?: number;
  where?: SoqlCondition;
  orderBy: SoqlOrder[];
  limit?: SoqlValue;
  offset?: SoqlValue;
  groupBy?: string[][];
  groupByCols?: number[];
  dateCalls?: SoqlDateCall[];
  allFields?: true;
  forUpdate?: true;
  grouping?: 'rollup' | 'cube';
  having?: SoqlCondition;
  aggregateInWhere?: true;
  invalidAggregate?: string;
  securityEnforced?: true;
  allRows?: true;
  accessMode?: 'system' | 'user';
  unsupported?: string;
  aliases?: string[];
  joins?: { written: string; path: string[] }[];
  refused?: string;
}

export interface SoqlDateCall {
  fn: string;
  path: string[];
  col: number;
  clause: 'select' | 'group' | 'where';
  value?: SoqlValue;
}

export type SoqlSelect =
  | { kind: 'field'; path: string[]; col: number; alias?: string; toLabel?: true; format?: true }
  | { kind: 'count' }
  | { kind: 'aggregate'; fn: AggregateFn; path: string[]; col: number; alias?: string }
  | { kind: 'children'; query: SoqlQuery }
  | { kind: 'typeof'; path: string[]; whens: { type: string; fields: string[][]; col: number }[]; else?: string[][]; col: number };

export type SoqlCondition =
  | { kind: 'and' | 'or'; items: SoqlCondition[] }
  | { kind: 'not'; item: SoqlCondition }
  | { kind: 'compare'; path: string[]; col: number; op: QueryOp; value: SoqlValue; fn?: AggregateFn; toLabel?: true };

export type SoqlPeriodUnit = 'day' | 'week' | 'month' | 'quarter' | 'year';

export type SoqlValue =
  | { kind: 'literal'; literal: Literal }
  | { kind: 'bind'; expr: Expr }
  | { kind: 'date'; text: string }
  | { kind: 'datetime'; text: string }
  | { kind: 'lastNDays'; days: number }
  | { kind: 'datetime'; text: string }
  | { kind: 'period'; name: string; unit: SoqlPeriodUnit; from: number; to: number }
  | { kind: 'list'; items: SoqlValue[] }
  | { kind: 'subquery'; query: SoqlQuery }
  | { kind: 'unsupported'; feature: string };

interface SoqlOrder {
  path: string[];
  col: number;
  desc: boolean;
  nullsLast: boolean;
  fn?: AggregateFn;
}

export type LiteralType = 'Integer' | 'Long' | 'Decimal' | 'Double' | 'String' | 'Boolean' | 'Null';

export interface Literal {
  kind: 'Literal';
  type: LiteralType;
  value: string | boolean | null;
  loc: Loc;
}

export interface NameExpr {
  kind: 'Name';
  name: string;
  loc: Loc;
}

export interface DotExpr {
  kind: 'Dot';
  target: Expr;
  name: string;
  safe: boolean;
  split?: boolean;
  nameLine: number;
  loc: Loc;
}

export interface CallExpr {
  kind: 'Call';
  target: Expr | null;
  name: string;
  args: Expr[];
  safe: boolean;
  split?: boolean;
  nameLine: number;
  loc: Loc;
}

export const BITWISE_OPS = ['&', '|', '^', '<<', '>>', '>>>'] as const;
export type BitwiseOp = (typeof BITWISE_OPS)[number];

export const SHIFT_OPS: readonly BitwiseOp[] = ['<<', '>>', '>>>'];

export function isBitwiseOp(op: string): op is BitwiseOp {
  return (BITWISE_OPS as readonly string[]).includes(op);
}

export type BinaryOp =
  | '+' | '-' | '*' | '/'
  | '==' | '!=' | '===' | '!=='
  | '<' | '<=' | '>' | '>='
  | '&&' | '||'
  | BitwiseOp
  | '??';

export interface BinaryExpr {
  kind: 'Binary';
  op: BinaryOp;
  left: Expr;
  right: Expr;
  loc: Loc;
}

export interface UnaryExpr {
  kind: 'Unary';
  op: '-' | '+' | '!' | '~';
  operand: Expr;
  loc: Loc;
}

export interface UpdateExpr {
  kind: 'Update';
  op: '++' | '--';
  prefix: boolean;
  target: Expr;
  opLine: number;
  loc: Loc;
}

export type AssignOp = '=' | '+=' | '-=' | '*=' | '/=' | `${BitwiseOp}=`;

export function bitwiseOfAssign(op: AssignOp): BitwiseOp | undefined {
  const plain = op.slice(0, -1);
  return isBitwiseOp(plain) ? plain : undefined;
}

export type ArithmeticOp = '+' | '-' | '*' | '/';

export function arithmeticOfAssign(op: AssignOp): ArithmeticOp | undefined {
  return op === '+=' ? '+' : op === '-=' ? '-' : op === '*=' ? '*' : op === '/=' ? '/' : undefined;
}

export interface AssignExpr {
  kind: 'Assign';
  op: AssignOp;
  target: Expr;
  value: Expr;
  loc: Loc;
}

interface ThisExpr {
  kind: 'This';
  loc: Loc;
}

interface SuperExpr {
  kind: 'Super';
  loc: Loc;
}

export interface NewExpr {
  kind: 'New';
  type: TypeRef;
  args: Expr[];
  init: CollectionInit | null;
  loc: Loc;
}

type CollectionInit =
  | { kind: 'Elements'; values: Expr[] }
  | { kind: 'Pairs'; pairs: { key: Expr; value: Expr }[] }
  | { kind: 'Size'; size: Expr };

export interface IndexExpr {
  kind: 'Index';
  target: Expr;
  index: Expr;
  loc: Loc;
}

export interface CtorCallExpr {
  kind: 'CtorCall';
  which: 'this' | 'super';
  args: Expr[];
  loc: Loc;
}

interface ConditionalExpr {
  kind: 'Conditional';
  cond: Expr;
  then: Expr;
  else: Expr;
  loc: Loc;
}

export interface CastExpr {
  kind: 'Cast';
  type: TypeRef;
  value: Expr;
  loc: Loc;
}

export interface InstanceOfExpr {
  kind: 'InstanceOf';
  value: Expr;
  type: TypeRef;
  loc: Loc;
}

interface TypeLiteral {
  kind: 'TypeLiteral';
  type: TypeRef;
  loc: Loc;
}
