// Checking a formula when FormulaEval builds it (cases formulaeval/006, 008, 009, 015-017): its syntax, its functions, the fields it reads and whether its result fits the declared return type. The org refuses with a System.FormulaValidationException and these messages.

import { ParseError, extractFieldsByCategory, parseFormula, walkAST, type ASTNode, type ExtractedFields } from '@napex/formula';
import { ApexException, NotImplementedError, findField, findRelationship, type FieldDescribe, type SObjectDescribe } from '@napex/apex-model';
import { registry } from './formula-eval.ts';
import { refusedInFormulas } from './composed-fields.ts';
import type { FormulaHost } from './formula-host.ts';

export interface Root {
  describe: SObjectDescribe;
  unreadable?: ReadonlySet<string>;
}

type ResultType = 'Text' | 'Number' | 'Boolean' | 'Date' | 'Date/Time' | 'Time';

export type ReturnKind = 'STRING' | 'ID' | 'BOOLEAN' | 'INTEGER' | 'LONG' | 'DECIMAL' | 'DOUBLE' | 'DATE' | 'DATETIME' | 'TIME';

const refuse = (message: string): never => {
  throw new ApexException('System.FormulaValidationException', message);
};

function parsed(host: FormulaHost, formula: string): ASTNode {
  try {
    return parseFormula(formula);
  } catch (err) {
    const message = err instanceof ParseError ? err.message : '';
    const extra = /^Expected EOF but got '(.*)' \(/.exec(message);
    if (extra) return refuse(`Syntax error. Extra ${extra[1]}`);
    if (message.startsWith("Unexpected token '' (EOF)")) return refuse("Syntax error.  Found 'end of formula'");
    throw new NotImplementedError(`FormulaEval: a formula the parser refuses (${(err as Error).message})`, host.loc);
  }
}

function checkFunctions(ast: ASTNode): void {
  walkAST(ast, (node) => {
    if (node.type === 'FunctionCall' && !registry.has(node.name)) refuse(`Unknown function ${node.name}. Check spelling.`);
  });
}

const parentsOf = (host: FormulaHost, relationship: FieldDescribe): SObjectDescribe[] =>
  (relationship.referenceTo ?? []).flatMap((name) => host.run.host.sobject(name) ?? []);

function fieldOf(host: FormulaHost, d: SObjectDescribe, name: string): FieldDescribe | undefined {
  const f = findField(d, name);
  if (!f && d.partial) throw new NotImplementedError(`FormulaEval: ${d.name}.${name}, as the schema of ${d.name} lists only some of its fields`, host.loc, 'project-data');
  return f;
}

function resolve(host: FormulaHost, root: Root, path: string): FieldDescribe {
  const parts = path.split('.');
  let describe = root.describe;
  for (const [i, part] of parts.entries()) {
    const unrecorded = root.unreadable !== undefined && i > 0;
    if (i === 0 && root.unreadable?.has(part.toLowerCase())) throw new NotImplementedError(`FormulaEval: ${path}, a member of the class the formula cannot read`, host.loc);
    if (i === parts.length - 1) {
      const field = fieldOf(host, describe, part);
      if (field && !(i === 0 && root.unreadable) && refusedInFormulas(describe, field)) return refuse(`Field ${part} does not exist. Check spelling.`);
      if (field) return field;
      if (unrecorded) throw new NotImplementedError(`FormulaEval: ${path}, a field of a record the class holds that the schema does not list`, host.loc, 'project-data');
      return refuse(root.unreadable ? `Field ${part} does not exist. Check spelling.` : `Could not access the following field: ${part}. Contact your administrator.`);
    }
    const lookup = findRelationship(describe, part);
    if (!lookup && unrecorded) throw new NotImplementedError(`FormulaEval: ${path}, a relationship of a record the class holds that the schema does not list`, host.loc, 'project-data');
    if (!lookup) return refuse(`Field ${part} does not exist. Check spelling.`);
    const next = parentsOf(host, lookup)[0];
    if (!next) throw new NotImplementedError(`FormulaEval: ${path}, through a lookup the schema does not describe`, host.loc, 'project-data');
    describe = next;
  }
  throw new NotImplementedError('FormulaEval: an empty field path', host.loc);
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

const PASS_THROUGH: Record<string, (args: number) => number[]> = {
  IF: () => [1, 2],
  BLANKVALUE: () => [0, 1],
  CASE: (n) => Array.from({ length: Math.max(0, Math.floor((n - 2) / 2)) }, (_, i) => 2 + 2 * i).concat(n % 2 === 0 ? [n - 1] : []),
};

const COMPARISONS = new Set(['=', '==', '<>', '!=', '<', '>', '<=', '>=', '&&', '||']);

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

const EQUALITY = new Set(['=', '==', '<>', '!=']);

function checkOperands(ast: ASTNode, typeOf: (n: ASTNode) => ResultType | undefined, field: (path: string) => FieldDescribe | undefined): void {
  walkAST(ast, (node) => {
    if (node.type === 'BinaryExpression' && EQUALITY.has(node.operator)) {
      const [left, right] = [typeOf(node.left), typeOf(node.right)];
      if (left && right && left !== right) refuse(`Incorrect parameter type for operator '${node.operator}'. Expected ${left}, received ${right}`);
    }
    if (node.type === 'BinaryExpression' && node.operator === '&' && [typeOf(node.left), typeOf(node.right)].includes('Number')) refuse("Incorrect parameter type for operator '&'. Expected Text, received Number");
    if (node.type !== 'FunctionCall') return;
    const [first] = node.args;
    const name = node.name.toUpperCase();
    if (name === 'CASE' && first) {
      const expected = typeOf(first);
      if (expected === 'Boolean') refuse("Incorrect argument type for function 'CASE()'. ");
      for (let i = 1; i < node.args.length - 1; i += 2) {
        const received = typeOf(node.args[i]!);
        if (expected && received && expected !== received) refuse(`Incorrect parameter type for function 'CASE()'. Expected ${expected}, received ${received}`);
      }
    }
    if (name === 'INCLUDES' && first && (first.type === 'StringLiteral' || (first.type === 'FieldReference' && isPlainText(field(first.parts.join('.')))))) {
      refuse("Incorrect parameter type for function 'INCLUDES()'. Expected Picklist, received Text");
    }
  });
}

const isPlainText = (f: FieldDescribe | undefined): boolean => !!f && f.type !== 'picklist' && f.type !== 'multipicklist' && resultOfField(f) === 'Text';

const RECORDED_ACTUAL = new Set<ResultType>(['Text', 'Number', 'Boolean', 'Date', 'Date/Time']);

function checkResultType(host: FormulaHost, actual: ResultType | undefined, returnKind: ReturnKind): void {
  if (!actual || COMPATIBLE[returnKind].includes(actual)) return;
  if (!RECORDED_ACTUAL.has(actual)) throw new NotImplementedError(`FormulaEval: a ${actual} result for the return type ${returnKind}`, host.loc);
  refuse(`Formula result is data type (${actual}), incompatible with expected data type (${EXPECTED_NAME[returnKind]}).`);
}

export function validateFormula(host: FormulaHost, root: Root, formula: string, returnKind: ReturnKind | undefined): ExtractedFields {
  const ast = parsed(host, formula);
  checkFunctions(ast);
  const refs = extractFieldsByCategory(formula);
  const fields = new Map(refs.objectFields.map((path) => [path, resolve(host, root, path)]));
  const typeOf = (node: ASTNode) => inferred(node, (path) => {
    const field = fields.get(path);
    return field && resultOfField(field);
  });
  checkOperands(ast, typeOf, (path) => fields.get(path));
  if (returnKind) checkResultType(host, typeOf(ast), returnKind);
  return refs;
}
