import type { ASTNode } from '../parser/ast.ts';
import type { FormulaValue, FormulaContext, EvaluationOptions } from '../evaluator/context.ts';
import type { Operand } from '../evaluator/quotients.ts';

export type EvaluateFn = (node: ASTNode) => FormulaValue;

export interface FunctionContext {
  evaluate: EvaluateFn;
  observe: (node: ASTNode) => Operand & { value: FormulaValue };
  equals: (left: ASTNode, a: FormulaValue, right: ASTNode, b: FormulaValue) => boolean | null;
  chargeRegex: (work: number) => void;
  resolvePrior: (parts: string[]) => FormulaValue;
  context: FormulaContext;
  options: EvaluationOptions;
  args: ASTNode[];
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
