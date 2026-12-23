import { Parser } from './parser/index.ts';
import { Evaluator } from './evaluator/evaluator.ts';
import { createDefaultRegistry } from './functions/registry.ts';
import type { ASTNode } from './parser/ast.ts';
import type { FormulaValue, FormulaContext, FormulaReturnType, EvaluationOptions } from './evaluator/context.ts';
import { FunctionRegistry } from './functions/registry.ts';
import { FormulaError } from './evaluator/errors.ts';
import { describeValueType, isDate, isSfTime } from './evaluator/coercion.ts';

/** Map FormulaReturnType to its display name for error messages. */
function returnTypeDisplayName(rt: FormulaReturnType): string {
  switch (rt) {
    case 'number':
      return 'Number';
    case 'string':
      return 'Text';
    case 'boolean':
      return 'Boolean';
    case 'date':
      return 'Date';
    case 'datetime':
      return 'Date/Time';
    case 'time':
      return 'Time';
  }
}

/** Check if a result value is compatible with the declared return type. */
function isCompatibleReturnType(value: FormulaValue, returnType: FormulaReturnType): boolean {
  if (value === null) return true; // null is compatible with any return type
  switch (returnType) {
    case 'number':
      return typeof value === 'number';
    case 'string':
      return typeof value === 'string';
    case 'boolean':
      return typeof value === 'boolean';
    case 'date':
    case 'datetime':
      return isDate(value);
    case 'time':
      return isSfTime(value);
  }
}

export function evaluateFormula(formula: string, context: FormulaContext, options?: EvaluationOptions): FormulaValue {
  const ast = Parser.parse(formula);
  const registry = createDefaultRegistry();
  const evaluator = new Evaluator(registry, context, options);
  const result = evaluator.evaluate(ast);

  // Validate return type when provided
  if (options?.returnType && !isCompatibleReturnType(result, options.returnType)) {
    const actual = describeValueType(result);
    const expected = returnTypeDisplayName(options.returnType);
    throw new FormulaError(`Formula result is data type (${actual}), incompatible with expected data type (${expected}).`);
  }

  return result;
}

export function parseFormula(formula: string): ASTNode {
  return Parser.parse(formula);
}

export function createEvaluator(registry?: FunctionRegistry, context?: FormulaContext, options?: EvaluationOptions): Evaluator {
  return new Evaluator(registry ?? createDefaultRegistry(), context ?? { record: {} }, options);
}

// Re-export types
export type {
  FormulaValue,
  FormulaContext,
  FormulaRecord,
  FormulaReturnType,
  EvaluationOptions,
  SfTime,
  GeoLocation,
} from './evaluator/context.ts';
export type { ASTNode } from './parser/ast.ts';
export { isFormulaValue, isFormulaRecord } from './evaluator/context.ts';
export { FormulaError, LexerError, ParseError } from './evaluator/errors.ts';
export { FunctionRegistry, createDefaultRegistry } from './functions/registry.ts';
export { Parser } from './parser/index.ts';
export { Evaluator } from './evaluator/evaluator.ts';
export { isBlank, isSfTime, isGeoLocation, isDate, isDateOnly, markDateTime, toNumber, toText, toBoolean } from './evaluator/coercion.ts';
export { extractFields, extractFieldsByCategory } from './extract.ts';
export type { ExtractedFields } from './extract.ts';
export { walkAST } from './parser/walk.ts';
export type { FieldSchema, SalesforceFieldType, FormulaType, SchemaInput } from './evaluator/schema.ts';
export { toFormulaType, SchemaMap, SCHEMA_SELF_KEY } from './evaluator/schema.ts';
