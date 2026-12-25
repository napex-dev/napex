import { FormulaError } from './evaluator/errors.ts';

export const MAX_SOURCE: number = 262_144;
export const MAX_TOKENS: number = 16_384;

export const MAX_DEPTH: number = 128;
export const MAX_TREE_DEPTH: number = 1024;
export const MAX_ARGS: number = 1024;
export const MAX_AST_NODES: number = MAX_TOKENS;
export const MAX_AST_TEXT: number = MAX_SOURCE;

export const MAX_EVAL_STEPS: number = MAX_TOKENS;
export const MAX_TEXT: number = 262_144;
export const MAX_EVAL_TEXT: number = 4_194_304;

export const MAX_REGEX_PATTERN: number = 512;
export const MAX_REGEX_INPUT: number = 65_536;
export const MAX_REGEX_PROGRAM: number = 4096;
export const MAX_REGEX_WORK: number = 8_388_608;

export const MAX_TAB_WIDTH: number = 128;
export const MAX_DOC_DEPTH: number = 2048;
export const MAX_LAYOUT_WORK: number = 4_194_304;
export const MAX_OUTPUT: number = 1_048_576;

export class Budget {
  private remaining: number;
  private readonly message: string;

  constructor(remaining: number, message: string) {
    this.remaining = remaining;
    this.message = message;
  }

  charge(cost: number = 1): void {
    this.remaining -= cost;
    if (this.remaining < 0) throw new FormulaError(this.message);
  }
}
