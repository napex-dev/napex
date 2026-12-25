// The save checks of a save attempt (docs/explanation/design/saves.md): the order the recordings pin for them.

import type { RowError } from '../order-of-execution/types.ts';
import { duplicateErrors } from '../duplicates/duplicate-rules.ts';
import type { SaveCheck } from './checked.ts';
import { requiredErrors } from './required-fields.ts';
import { uniqueErrors } from './unique-fields.ts';
import { validationErrors } from './validation-rules.ts';

export function customValidationErrors(at: SaveCheck, system: () => RowError | null): RowError[] {
  const rules = validationErrors(at);
  if (rules.length) return rules;
  const required = requiredErrors(at);
  if (required.length) return required;
  const refused = system();
  return refused ? [refused] : [];
}

export function duplicateRuleErrors(at: SaveCheck): RowError[] {
  const duplicates = duplicateErrors(at);
  return duplicates.length ? duplicates : uniqueErrors(at);
}
