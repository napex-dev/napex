// Whether an operand is known to be something other than text, which decides what two blanks compare as under = and CASE (case formulaeval/028).

import type { ASTNode } from '../parser/ast.ts';
import type { FormulaType } from './schema.ts';

const TEXTLESS_TYPES = new Set<FormulaType>(['number', 'boolean', 'date', 'datetime', 'time', 'geolocation']);

const TEXTLESS_FUNCTIONS = new Set(['ABS', 'CEILING', 'DATE', 'DATETIMEVALUE', 'DATEVALUE', 'DAY', 'FIND', 'FLOOR', 'LEN', 'MAX', 'MIN', 'MOD', 'MONTH', 'NOW', 'ROUND', 'SQRT', 'TIMENOW', 'TIMEVALUE', 'TODAY', 'VALUE', 'YEAR']);

const RESULT_ARGUMENTS: Record<string, (count: number) => number[]> = {
  IF: () => [1, 2],
  BLANKVALUE: () => [0, 1],
  NULLVALUE: () => [0, 1],
  CASE: (count) => Array.from({ length: Math.max(0, Math.floor((count - 2) / 2)) }, (_, i) => 2 + 2 * i).concat(count - 1),
};

export function isTextless(node: ASTNode, fieldType: (parts: string[]) => FormulaType | undefined): boolean {
  const of = (n: ASTNode): boolean => isTextless(n, fieldType);
  switch (node.type) {
    case 'NumberLiteral':
    case 'BooleanLiteral':
      return true;
    case 'FieldReference': {
      const type = fieldType(node.parts);
      return type !== undefined && TEXTLESS_TYPES.has(type);
    }
    case 'FunctionCall': {
      const name = node.name.toUpperCase();
      return TEXTLESS_FUNCTIONS.has(name) || (RESULT_ARGUMENTS[name]?.(node.args.length) ?? []).some((i) => node.args[i] !== undefined && of(node.args[i]!));
    }
    case 'BinaryExpression':
      return ['-', '*', '/', '^'].includes(node.operator);
    case 'UnaryExpression':
      return true;
    default:
      return false;
  }
}
