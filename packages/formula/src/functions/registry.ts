import type { ASTNode } from '../parser/ast.ts';
import type { FormulaValue, FormulaContext, EvaluationOptions } from '../evaluator/context.ts';
import { registerLogicalFunctions } from './logical.ts';
import { registerMathFunctions } from './math.ts';
import { registerTextFunctions } from './text.ts';
import { registerDateTimeFunctions } from './date-time.ts';

export type EvaluateFn = (node: ASTNode) => FormulaValue;

export interface FunctionContext {
  evaluate: EvaluateFn;
  /** Charge pattern matching against the enclosing evaluation's work limit. */
  chargeRegex: (work: number) => void;
  /**
   * Resolve a field path against `priorRecord` the way the current record is resolved, including
   * schema validation and typing. Null without a prior record.
   */
  resolvePrior: (parts: string[]) => FormulaValue;
  context: FormulaContext;
  options: EvaluationOptions;
  args: ASTNode[]; // raw AST nodes (for lazy evaluation)
}

export type FormulaFunction = (ctx: FunctionContext) => FormulaValue;

export class FunctionRegistry {
  private functions: Map<string, FormulaFunction> = new Map();

  register(name: string, fn: FormulaFunction): void {
    this.functions.set(name.toUpperCase(), fn);
  }

  get(name: string): FormulaFunction | undefined {
    return this.functions.get(name.toUpperCase());
  }

  has(name: string): boolean {
    return this.functions.has(name.toUpperCase());
  }
}

export function createDefaultRegistry(): FunctionRegistry {
  const registry = new FunctionRegistry();
  registerLogicalFunctions(registry);
  registerMathFunctions(registry);
  registerTextFunctions(registry);
  registerDateTimeFunctions(registry);
  return registry;
}
