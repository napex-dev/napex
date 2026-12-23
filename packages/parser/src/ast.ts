// Our own Apex AST. Nothing outside this package sees apex-parser's parse tree,
// so the parser can be swapped or upgraded without touching the runtime.

export interface Loc {
  file: string;
  line: number;
  col: number;
}

export interface TypeRef {
  /** Dotted name as written, e.g. "Integer", "System.Type", "List". */
  name: string;
  /** Type arguments. Array syntax is mapped to List: `Integer[]` is `List<Integer>`. */
  args: TypeRef[];
  loc: Loc;
}

export interface Annotation {
  name: string;
  /** `@IsTest(SeeAllData=true)`: values by lowercase name, as written, string quotes removed. */
  params: Record<string, string>;
  loc: Loc;
}

// ---------- Declarations ----------

/** A class, interface or enum. Interfaces have only bodiless methods; enums only constants. */
export interface ClassDecl {
  kind: 'Class';
  typeKind: 'class' | 'interface' | 'enum';
  name: string;
  /** The superclass of a class. */
  extends: TypeRef | null;
  /** Interfaces a class implements, or that an interface extends. */
  implements: TypeRef[];
  /** An enum's constants, in ordinal order. */
  enumConstants: { name: string; loc: Loc }[];
  modifiers: string[];
  annotations: Annotation[];
  /** Fields in declaration order (also the order `System.debug` prints them in). */
  fields: FieldDecl[];
  properties: PropertyDecl[];
  constructors: ConstructorDecl[];
  methods: MethodDecl[];
  /** Field initializers and initializer blocks, in source order; they run in this order. */
  initializers: Initializer[];
  /** Nested classes, interfaces and enums. */
  classes: ClassDecl[];
  /** Members we cannot run yet: using the class fails loudly. */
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

/** `T name { get; set; }`. An accessor with a null body is automatic. */
export interface PropertyDecl {
  kind: 'Property';
  name: string;
  type: TypeRef;
  modifiers: string[];
  annotations: Annotation[];
  getter: Accessor | null;
  setter: Accessor | null;
  /** The line of the name, where `loc` is the start of the declaration; so on every `nameLine`. */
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
  modifiers: string[];
  annotations: Annotation[];
  params: Param[];
  body: Block;
  loc: Loc;
}

/** `Integer x = 5;` as a member, or an `{ ... }` / `static { ... }` block. */
export type Initializer =
  | { kind: 'FieldInit'; static: boolean; name: string; value: Expr; loc: Loc }
  | { kind: 'InitBlock'; static: boolean; body: Block; loc: Loc };

export interface MethodDecl {
  kind: 'Method';
  name: string;
  modifiers: string[];
  annotations: Annotation[];
  /** null means void. */
  returnType: TypeRef | null;
  params: Param[];
  body: Block | null;
  nameLine: number;
  loc: Loc;
}

export interface Param {
  name: string;
  type: TypeRef;
  loc: Loc;
}

/** An anonymous Apex script: statements run in order, methods are hoisted. */
export interface AnonymousUnit {
  kind: 'Anonymous';
  classes: ClassDecl[];
  methods: MethodDecl[];
  body: Block;
  loc: Loc;
}

/** When a trigger runs: `before insert`, `after delete`, ... */
export type TriggerEvent = `${'before' | 'after'} ${'insert' | 'update' | 'delete' | 'undelete'}`;

/**
 * A .trigger file. Its body runs as anonymous Apex does: members declared in
 * it are the body's own, and a field declaration is a local variable.
 */
export interface TriggerDecl {
  kind: 'Trigger';
  name: string;
  /** The SObject, as written. */
  sobject: string;
  events: TriggerEvent[];
  unit: AnonymousUnit;
  loc: Loc;
}

// ---------- Statements ----------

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
  loc: Loc;
}

export interface ExprStmt {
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

/** `for (T x : iterable) body`. */
export interface ForEachStmt {
  kind: 'ForEach';
  type: TypeRef;
  name: string;
  iterable: Expr;
  body: Stmt;
  /** The line of the loop variable's name. */
  nameLine: number;
  loc: Loc;
}

export interface ReturnStmt {
  kind: 'Return';
  value: Expr | null;
  loc: Loc;
}

export interface BreakStmt {
  kind: 'Break';
  loc: Loc;
}

export interface ContinueStmt {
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

export interface CatchClause {
  /** The caught type as written, e.g. "Exception" or "Outer.MyException". */
  type: TypeRef;
  name: string;
  body: Block;
  loc: Loc;
}

/** `insert records;`, `upsert records Account.Field__c;`, ... */
export interface DmlStmt {
  kind: 'Dml';
  op: 'insert' | 'update' | 'upsert' | 'delete' | 'undelete' | 'merge';
  /** The record or records; for merge, the master record. */
  value: Expr;
  /** merge: the records merged into the master. */
  others?: Expr;
  /** upsert: the external Id field, as written (`Account.Code__c`). */
  field?: string;
  /** `as user` / `as system`. */
  access?: 'user' | 'system';
  loc: Loc;
}

/** `System.runAs(user) { ... }`: the block runs as the user. The arguments as written, so the checker can reject a wrong count. */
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

/** `switch on value { when ... { } when else { } }`. The first matching `when` runs. */
export interface SwitchStmt {
  kind: 'Switch';
  value: Expr;
  whens: WhenClause[];
  else: Block | null;
  loc: Loc;
}

export interface WhenClause {
  /** `when 1, 2`: any of them matches. */
  values: WhenValue[];
  /** `when Account a`: matches a value of that type and binds it to `a` in the body; `values` is empty. */
  typed?: { type: TypeRef; name: string };
  body: Block;
  loc: Loc;
}

/** A literal (`1`, `'a'`, `null`, `5L`, `-1`) or an enum constant's name (`RED`). */
export type WhenValue = { kind: 'Literal'; literal: Literal } | { kind: 'Enum'; name: string; loc: Loc };

/**
 * A construct the mapper recognises but the runtime does not support yet.
 * Executing or evaluating it raises `not implemented: <feature>`.
 */
export interface Unsupported {
  kind: 'Unsupported';
  feature: string;
  loc: Loc;
}

// ---------- Expressions ----------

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

/** Inline SOSL: `[FIND :term RETURNING Account(Id, Name)]`. `find` is the bound term, null for a literal one (a test cannot tell). */
export interface SoslExpr {
  kind: 'Sosl';
  find: Expr | null;
  /** The search scope (`IN NAME FIELDS`); null when the query does not write one. */
  scope: SoslScope | null;
  returning: SoslReturning[];
  /** The WITH clauses, then LIMIT; the search decides what each does. */
  clauses: SoslClause[];
  loc: Loc;
}

export type SoslScope = 'ALL' | 'NAME' | 'EMAIL' | 'PHONE' | 'SIDEBAR';

export type SoslClause =
  | { kind: 'limit'; n: number }
  | { kind: 'limitBind'; name: string }
  | { kind: 'spellCorrection'; on: boolean }
  | { kind: 'snippet' }
  | { kind: 'metadata'; value: string }
  | { kind: 'division' }
  | { kind: 'dataCategory'; group: string }
  | { kind: 'pricebookId' }
  /** WITH USER_MODE or WITH SYSTEM_MODE: what the running user's permissions drop from the results (docs/explanation/design/access.md). */
  | { kind: 'mode'; mode: 'user' | 'system' }
  /** A clause not modelled (NETWORK, HIGHLIGHT, ...), as written. */
  | { kind: 'other'; text: string };

export interface SoslReturning {
  object: string;
  fields: string[];
  /** The filter, sort and paging written inside the parentheses, as SOQL text (bind variables stay `:name`). */
  where?: string;
  orderBy?: string;
  limit?: string;
  offset?: string;
}

/** Inline SOQL: `[SELECT Name FROM Account WHERE Id = :id]`. */
export interface SoqlExpr {
  kind: 'Soql';
  query: SoqlQuery;
  /** The query as written between the brackets: compile errors point into it. */
  text: string;
  loc: Loc;
}

export interface SoqlQuery {
  select: SoqlSelect[];
  from: string;
  /** Where `from` starts in `text` (1-based), for "No such column" errors. */
  fromCol?: number;
  where?: SoqlCondition;
  orderBy: SoqlOrder[];
  limit?: SoqlValue;
  offset?: SoqlValue;
  /** GROUP BY: the field paths. */
  groupBy?: string[][];
  /** GROUP BY ROLLUP(..) or CUBE(..): the groups also come as subtotals (cases soql/210-213). */
  grouping?: 'rollup' | 'cube';
  /** HAVING: comparisons name an aggregate (`fn`) or a grouped field. */
  having?: SoqlCondition;
  /** An aggregate function in WHERE: the org refuses the query (case soql/057). */
  aggregateInWhere?: true;
  /** ORDER BY toLabel(..): the org refuses it, "Invalid aggregate function: toLabel" (case soql/101). */
  invalidAggregate?: string;
  /** WITH SECURITY_ENFORCED: Database.query refuses it (case soql/047). */
  securityEnforced?: true;
  /** ALL ROWS: deleted records are read too (case dml/093). */
  allRows?: true;
  /** WITH SYSTEM_MODE or WITH USER_MODE: the same rows for the admin the cases run as (cases soql/062, tests/Tst_WithMode). */
  accessMode?: 'system' | 'user';
  /** A clause or form napex does not run yet: running the query is a gap. */
  unsupported?: string;
  /** The aliases FROM gives, lower case; the field paths are written without them (map/soql-from). */
  aliases?: string[];
  /** `FROM Contact c, c.Account a`: each later entry as written, and the parent path it names from the object. */
  joins?: { written: string; path: string[] }[];
  /** A form the org refuses, with its message (cases soql/237, 239, 240). */
  refused?: string;
}

/** A field path (`Name`, `Account.Owner.Name`), `COUNT()`, or a child subquery. */
export type SoqlSelect =
  /** `toLabel` selects a picklist's label: `toLabel(Type)`. */
  /** `FORMAT(Amount) Amt`: the value as text in the user's locale, under the alias. */
  | { kind: 'field'; path: string[]; col: number; alias?: string; toLabel?: true; format?: true }
  | { kind: 'count' }
  /** `SUM(Amount) total`, `COUNT(Id)`: an aggregate of a field path. */
  | { kind: 'aggregate'; fn: SoqlAggregateFn; path: string[]; col: number; alias?: string }
  | { kind: 'children'; query: SoqlQuery }
  /** `TYPEOF What WHEN Account THEN Name ELSE Id END`: the fields to read from a parent, by the type it is. */
  | { kind: 'typeof'; path: string[]; whens: { type: string; fields: string[][] }[]; else?: string[][]; col: number };

export type SoqlCondition =
  | { kind: 'and' | 'or'; items: SoqlCondition[] }
  | { kind: 'not'; item: SoqlCondition }
  | { kind: 'compare'; path: string[]; col: number; op: SoqlOp; value: SoqlValue; fn?: SoqlAggregateFn; /** `toLabel(Type) = ..`: compared as the label. */ toLabel?: true };

export type SoqlAggregateFn = 'count' | 'count_distinct' | 'sum' | 'avg' | 'min' | 'max' | 'grouping';

export type SoqlOp = '=' | '!=' | '<' | '>' | '<=' | '>=' | 'like' | 'in' | 'not in' | 'includes' | 'excludes';

export type SoqlPeriodUnit = 'day' | 'week' | 'month' | 'quarter' | 'year';

export type SoqlValue =
  | { kind: 'literal'; literal: Literal }
  | { kind: 'bind'; expr: Expr }
  /** A date literal: `2024-05-01`. */
  | { kind: 'date'; text: string }
  /** A datetime literal: `2024-05-01T13:00:00Z`, or with an offset. */
  | { kind: 'datetime'; text: string }
  | { kind: 'lastNDays'; days: number }
  /** A datetime literal: `2024-05-01T10:00:00Z`, or with an offset. */
  | { kind: 'datetime'; text: string }
  /** A relative date literal (`TODAY`, `LAST_MONTH`): the units `from` to `to` counted from the running user's current one (case soql/150). */
  | { kind: 'period'; name: string; unit: SoqlPeriodUnit; from: number; to: number }
  | { kind: 'list'; items: SoqlValue[] }
  /** A semi-join: `Id IN (SELECT AccountId FROM Contact ...)`. */
  | { kind: 'subquery'; query: SoqlQuery }
  | { kind: 'unsupported'; feature: string };

export interface SoqlOrder {
  path: string[];
  desc: boolean;
  /** NULLS FIRST is the default either way (case soql/018). */
  nullsLast: boolean;
  /** ORDER BY an aggregate of the path: `ORDER BY SUM(Amount)`. */
  fn?: SoqlAggregateFn;
}

export type LiteralType = 'Integer' | 'Long' | 'Decimal' | 'Double' | 'String' | 'Boolean' | 'Null';

export interface Literal {
  kind: 'Literal';
  type: LiteralType;
  /** Source text for numbers (without L/D suffix), decoded text for strings. */
  value: string | boolean | null;
  loc: Loc;
}

export interface NameExpr {
  kind: 'Name';
  name: string;
  loc: Loc;
}

/** `target.name` — a field, or part of a qualified name such as `System.Type`. */
export interface DotExpr {
  kind: 'Dot';
  target: Expr;
  name: string;
  safe: boolean;
  nameLine: number;
  loc: Loc;
}

/** `name(args)` when target is null, else `target.name(args)`. */
export interface CallExpr {
  kind: 'Call';
  target: Expr | null;
  name: string;
  args: Expr[];
  safe: boolean;
  nameLine: number;
  loc: Loc;
}

/** The bitwise binary operators: the one list the mapper, checker and runtime share. */
export const BITWISE_OPS = ['&', '|', '^', '<<', '>>', '>>>'] as const;
export type BitwiseOp = (typeof BITWISE_OPS)[number];

/** The shift operators among the bitwise ones: the result keeps the left operand's type. */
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
  loc: Loc;
}

export type AssignOp = '=' | '+=' | '-=' | '*=' | '/=' | `${BitwiseOp}=`;

/** The bitwise operator behind a compound assignment (`<<=` is `<<`); undefined for the others. */
export function bitwiseOfAssign(op: AssignOp): BitwiseOp | undefined {
  const plain = op.slice(0, -1);
  return isBitwiseOp(plain) ? plain : undefined;
}

export interface AssignExpr {
  kind: 'Assign';
  op: AssignOp;
  target: Expr;
  value: Expr;
  loc: Loc;
}

export interface ThisExpr {
  kind: 'This';
  loc: Loc;
}

/** `super`, valid only as the target of a method call: `super.name()`. */
export interface SuperExpr {
  kind: 'Super';
  loc: Loc;
}

/**
 * `new T(args)`, or a collection creator: `new List<T>{a, b}`, `new T[]{a, b}`,
 * `new Map<K, V>{k => v}`, `new T[n]`. Array creators have type `List<T>`.
 */
export interface NewExpr {
  kind: 'New';
  type: TypeRef;
  args: Expr[];
  init: CollectionInit | null;
  loc: Loc;
}

export type CollectionInit =
  /** `{a, b}`: elements added in order. `{}` is an empty element list. */
  | { kind: 'Elements'; values: Expr[] }
  /** `{k => v, ...}`: entries put in order. */
  | { kind: 'Pairs'; pairs: { key: Expr; value: Expr }[] }
  /** `new T[n]`: n null elements. */
  | { kind: 'Size'; size: Expr };

/** `target[index]`. */
export interface IndexExpr {
  kind: 'Index';
  target: Expr;
  index: Expr;
  loc: Loc;
}

/** `this(args)` or `super(args)` as the first statement of a constructor. */
export interface CtorCallExpr {
  kind: 'CtorCall';
  which: 'this' | 'super';
  args: Expr[];
  loc: Loc;
}

export interface ConditionalExpr {
  kind: 'Conditional';
  cond: Expr;
  then: Expr;
  else: Expr;
  loc: Loc;
}

/** `(T) value`. */
export interface CastExpr {
  kind: 'Cast';
  type: TypeRef;
  value: Expr;
  loc: Loc;
}

/** `value instanceof T`. */
export interface InstanceOfExpr {
  kind: 'InstanceOf';
  value: Expr;
  type: TypeRef;
  loc: Loc;
}

/** `T.class`: the System.Type of T. */
export interface TypeLiteral {
  kind: 'TypeLiteral';
  type: TypeRef;
  loc: Loc;
}
