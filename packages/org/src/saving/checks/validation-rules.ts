// Save check: validation rules (docs/explanation/design/saves.md, case dml/142). A rule whose error condition formula is true refuses the save with its message; one the formula engine cannot run stops the save.

import { findField, type SObjectDescribe, type ValidationRule } from '@napex/apex-model';
import type { RowError } from '../order-of-execution/types.ts';
import type { SaveCheck } from './checked.ts';

const errorField = (d: SObjectDescribe, rule: ValidationRule): string[] => (rule.field ? [findField(d, rule.field)?.name ?? rule.field] : []);

export function validationErrors(at: SaveCheck): RowError[] {
  const rules = at.describe.validationRules;
  if (!rules?.length) return [];
  const fails = at.org.validationFailures(at);
  return rules.filter(fails).map((rule) => ({ code: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: rule.message, fields: errorField(at.describe, rule) }));
}
