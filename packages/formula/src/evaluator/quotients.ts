// A quotient that does not end: the org computes it in decimals and Napex in doubles, so where the two could be told apart the formula stops (case formulaeval/033).

import type { ASTNode } from '../parser/ast.ts';
import { significantDigits } from './decimal.ts';
import { FormulaError } from './errors.ts';

export interface Operand {
  value: unknown;
  inexact: boolean;
}

const ROUNDING = new Set(['ROUND', 'FLOOR', 'CEILING', 'MFLOOR', 'MCEILING', 'TRUNC']);

export const settlesQuotients = (node: ASTNode): boolean => node.type === 'FunctionCall' && ROUNDING.has(node.name);

const CLOSE = 1e-12;

const near = (a: number, b: number): boolean => Math.abs(a - b) <= CLOSE * Math.max(1, Math.abs(a), Math.abs(b));

export const isWholeAfterQuotient = ({ value, inexact }: Operand): boolean => inexact && typeof value === 'number' && near(value, Math.round(value));

export function refuseCloseComparison(left: Operand, right: Operand): void {
  const a = left.value;
  const b = right.value;
  if (typeof a !== 'number' || typeof b !== 'number' || !near(a, b)) return;
  const long = a !== b && (significantDigits(a) > 15 || significantDigits(b) > 15);
  if (left.inexact || right.inexact || long) throw new FormulaError('a comparison of numbers that differ by less than a double holds after a division');
}

export function refuseQuotientText({ value, inexact }: Operand): void {
  if (inexact && typeof value === 'number') throw new FormulaError('TEXT of a number with more than 15 significant digits');
}

export function refuseHalfQuotient({ value, inexact }: Operand, places: unknown): void {
  if (!inexact || typeof value !== 'number' || typeof places !== 'number') return;
  const shifted = Math.abs(value) * 10 ** Math.trunc(places);
  if (near(shifted - Math.floor(shifted), 0.5)) throw new FormulaError('ROUND of a quotient on the half');
}
