// Checking a formula when FormulaEval builds it (cases formulaeval/006, 008, 009, 015-017): its syntax, its functions, the fields it reads and whether its result fits the declared return type. The org refuses with a System.FormulaValidationException and these messages.

import { ParseError, extractFieldsByCategory, parseFormula, walkAST, type ASTNode, type ExtractedFields } from '@napex/formula';
import { ApexException, NotImplementedError, findField, findRelationship, type FieldDescribe, type NativeContext, type SObjectDescribe } from '@napex/plugin-api';
import { registry } from './formula-eval.ts';

/** What a formula's fields are read from: an SObject, or a class whose members `unreadable` lists the unreadable ones of. */
export interface Root {
  describe: SObjectDescribe;
  /** Set for a class: its members are the first path segment, with the messages the org gives for them. */
  unreadable?: ReadonlySet<string>;
}

/** A formula's result type as the org names it in its message. */
type ResultType = 'Text' | 'Number' | 'Boolean' | 'Date' | 'Date/Time' | 'Time';

/** The declared return types, as FormulaEval.FormulaReturnType names them. */
export type ReturnKind = 'STRING' | 'ID' | 'BOOLEAN' | 'INTEGER' | 'LONG' | 'DECIMAL' | 'DOUBLE' | 'DATE' | 'DATETIME' | 'TIME';

const refuse = (message: string): never => {
  throw new ApexException('System.FormulaValidationException', message);
};

/** The syntax errors the org words (cases formulaeval/006); any other the engine reports is a Gap. */
function parsed(ctx: NativeContext, formula: string): ASTNode {
  try {
    return parseFormula(formula);
  } catch (err) {
    const message = err instanceof ParseError ? err.message : '';
    const extra = /^Expected EOF but got '(.*)' \(/.exec(message);
    if (extra) return refuse(`Syntax error. Extra ${extra[1]}`);
    if (message.startsWith("Unexpected token '' (EOF)")) return refuse("Syntax error.  Found 'end of formula'");
    throw new NotImplementedError(`FormulaEval: a formula the parser refuses (${(err as Error).message})`, ctx.loc);
  }
}

function checkFunctions(ast: ASTNode): void {
  walkAST(ast, (node) => {
    if (node.type === 'FunctionCall' && !registry.has(node.name)) refuse(`Unknown function ${node.name}. Check spelling.`);
  });
}

const parentsOf = (ctx: NativeContext, relationship: FieldDescribe): SObjectDescribe[] =>
  (relationship.referenceTo ?? []).flatMap((name) => ctx.sobject(name) ?? []);

/** A field of an object, with the Gap a partial describe makes of a name it does not list. */
function fieldOf(ctx: NativeContext, d: SObjectDescribe, name: string): FieldDescribe | undefined {
  const f = findField(d, name);
  if (!f && d.partial) throw new NotImplementedError(`FormulaEval: ${d.name}.${name}, as the schema of ${d.name} lists only some of its fields`, ctx.loc);
  return f;
}

/** The field a path ends at, or the org's refusal. A path through a lookup to several objects is followed to the first. */
function resolve(ctx: NativeContext, root: Root, path: string): FieldDescribe {
  const parts = path.split('.');
  let describe = root.describe;
  for (const [i, part] of parts.entries()) {
    // Through a class's record the org's wording for a missing field is not recorded.
    const unrecorded = root.unreadable !== undefined && i > 0;
    if (i === 0 && root.unreadable?.has(part.toLowerCase())) throw new NotImplementedError(`FormulaEval: ${path}, a member of the class the formula cannot read`, ctx.loc);
    if (i === parts.length - 1) {
      const field = fieldOf(ctx, describe, part);
      if (field) return field;
      if (unrecorded) throw new NotImplementedError(`FormulaEval: ${path}, a field of a record the class holds that the schema does not list`, ctx.loc);
      return refuse(root.unreadable ? `Field ${part} does not exist. Check spelling.` : `Could not access the following field: ${part}. Contact your administrator.`);
    }
    const lookup = findRelationship(describe, part);
    if (!lookup && unrecorded) throw new NotImplementedError(`FormulaEval: ${path}, a relationship of a record the class holds that the schema does not list`, ctx.loc);
    if (!lookup) return refuse(`Field ${part} does not exist. Check spelling.`);
    const next = parentsOf(ctx, lookup)[0];
    if (!next) throw new NotImplementedError(`FormulaEval: ${path}, through a lookup the schema does not describe`, ctx.loc);
    describe = next;
  }
  throw new NotImplementedError('FormulaEval: an empty field path', ctx.loc);
}

const RESULT_OF_FIELD: Record<string, ResultType> = {
  int: 'Number',
  double: 'Number',
  currency: 'Number',
  percent: 'Number',
  boolean: 'Boolean',
  date: 'Date',
  datetime: 'Date/Time',
  time: 'Time',
};

/** The result type of a field: text for the types that hold text, ids and picklists included. */
const resultOfField = (f: FieldDescribe): ResultType | undefined => RESULT_OF_FIELD[f.type] ?? (f.type === 'location' || f.type === 'address' || f.type === 'complexvalue' ? undefined : 'Text');

const FUNCTION_RESULTS: Record<string, ResultType> = {
  ...Object.fromEntries(['AND', 'OR', 'NOT', 'ISBLANK', 'ISNULL', 'ISNUMBER', 'ISPICKVAL', 'CONTAINS', 'BEGINS', 'REGEX', 'ISCHANGED', 'ISNEW'].map((n) => [n, 'Boolean' as const])),
  ...Object.fromEntries(['TEXT', 'LEFT', 'RIGHT', 'MID', 'TRIM', 'UPPER', 'LOWER', 'LPAD', 'RPAD', 'SUBSTITUTE', 'CASESAFEID', 'BR', 'HYPERLINK'].map((n) => [n, 'Text' as const])),
  ...Object.fromEntries(['LEN', 'VALUE', 'ABS', 'ROUND', 'CEILING', 'FLOOR', 'MAX', 'MIN', 'MOD', 'SQRT', 'LN', 'LOG', 'EXP', 'FIND', 'YEAR', 'MONTH', 'DAY'].map((n) => [n, 'Number' as const])),
  TODAY: 'Date',
  DATE: 'Date',
  DATEVALUE: 'Date',
  NOW: 'Date/Time',
  DATETIMEVALUE: 'Date/Time',
  TIMEVALUE: 'Time',
};

/** Functions that give the type of one of their arguments: the first that has a known type, among those at these positions. */
const PASS_THROUGH: Record<string, (args: number) => number[]> = {
  IF: () => [1, 2],
  BLANKVALUE: () => [0, 1],
  CASE: (n) => Array.from({ length: Math.max(0, Math.floor((n - 2) / 2)) }, (_, i) => 2 + 2 * i).concat(n % 2 === 0 ? [n - 1] : []),
};

const COMPARISONS = new Set(['=', '==', '<>', '!=', '<', '>', '<=', '>=', '&&', '||']);

/** A node's result type, where it can be told from the syntax and the fields alone. undefined where it cannot. */
function inferred(node: ASTNode, fieldResult: (path: string) => ResultType | undefined): ResultType | undefined {
  const of = (n: ASTNode) => inferred(n, fieldResult);
  switch (node.type) {
    case 'NumberLiteral':
      return 'Number';
    case 'StringLiteral':
      return 'Text';
    case 'BooleanLiteral':
      return 'Boolean';
    case 'NullLiteral':
      return undefined;
    case 'FieldReference':
      return fieldResult(node.parts.join('.'));
    case 'UnaryExpression':
      return node.operator === '!' || node.operator.toUpperCase() === 'NOT' ? 'Boolean' : 'Number';
    case 'FunctionCall': {
      const name = node.name.toUpperCase();
      const known = FUNCTION_RESULTS[name];
      if (known) return known;
      const picks = PASS_THROUGH[name]?.(node.args.length) ?? [];
      return picks.map((i) => node.args[i]).flatMap((a) => (a ? (of(a) ?? []) : []))[0];
    }
    case 'BinaryExpression':
      return binaryResult(node.operator, of(node.left), of(node.right));
  }
}

function binaryResult(operator: string, left: ResultType | undefined, right: ResultType | undefined): ResultType | undefined {
  if (operator === '&') return 'Text';
  if (COMPARISONS.has(operator)) return 'Boolean';
  if (operator === '*' || operator === '/' || operator === '^') return 'Number';
  if (left === 'Number' && right === 'Number') return 'Number';
  if (operator === '+' && (left === 'Text' || right === 'Text')) return 'Text';
  return undefined;
}

const COMPATIBLE: Record<ReturnKind, ResultType[]> = {
  STRING: ['Text'],
  ID: ['Text'],
  BOOLEAN: ['Boolean'],
  INTEGER: ['Number'],
  LONG: ['Number'],
  DECIMAL: ['Number'],
  DOUBLE: ['Number'],
  DATE: ['Date', 'Date/Time'],
  DATETIME: ['Date/Time'],
  TIME: ['Time'],
};

const EXPECTED_NAME: Record<ReturnKind, string> = {
  STRING: 'String',
  ID: 'Id',
  BOOLEAN: 'Boolean',
  INTEGER: 'Integer',
  LONG: 'Long',
  DECIMAL: 'Decimal',
  DOUBLE: 'Double',
  DATE: 'Date',
  DATETIME: 'Datetime',
  TIME: 'Time',
};

/** The result types whose mismatches are recorded (case formulaeval/016); a Time result's are not. */
const RECORDED_ACTUAL = new Set<ResultType>(['Text', 'Number', 'Boolean', 'Date', 'Date/Time']);

function checkResultType(ctx: NativeContext, actual: ResultType | undefined, returnKind: ReturnKind): void {
  if (!actual || COMPATIBLE[returnKind].includes(actual)) return;
  if (!RECORDED_ACTUAL.has(actual)) throw new NotImplementedError(`FormulaEval: a ${actual} result for the return type ${returnKind}`, ctx.loc);
  refuse(`Formula result is data type (${actual}), incompatible with expected data type (${EXPECTED_NAME[returnKind]}).`);
}

/** Refuses a formula the org would not build; returns what it reads. `returnKind` is undefined for a template's merge field, whose result is text. */
export function validateFormula(ctx: NativeContext, root: Root, formula: string, returnKind: ReturnKind | undefined): ExtractedFields {
  const ast = parsed(ctx, formula);
  checkFunctions(ast);
  const refs = extractFieldsByCategory(formula);
  const types = new Map(refs.objectFields.map((path) => [path, resultOfField(resolve(ctx, root, path))]));
  if (returnKind) checkResultType(ctx, inferred(ast, (path) => types.get(path)), returnKind);
  return refs;
}
