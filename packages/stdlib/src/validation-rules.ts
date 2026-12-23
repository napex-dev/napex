// Save check: validation rules (docs/explanation/design/saves.md, case dml/142). A rule whose error condition formula is true refuses the save with its message; one the formula engine cannot run stops the save.

import { findField, type FieldDescribe, type SObjectDescribe, type ValidationRule } from '@napex/plugin-api';
import type { StoredFields } from './order-of-execution/stored-row.ts';
import type { RowError } from './order-of-execution/index.ts';
import { evaluate, fieldsSource, storedSource } from './formula-eval.ts';
import type { SaveCheck } from './save-checks.ts';
import { runningUserId } from './userinfo.ts';

/**
 * A rule as the formula it is: a checkbox formula, built once per rule so the parsed formula and its field types are kept.
 * A rule has no setting for blanks: a blank number is blank, and zero is not (case dml/142).
 */
const formulas = new WeakMap<ValidationRule, FieldDescribe>();

function formulaOf(rule: ValidationRule): FieldDescribe {
  let f = formulas.get(rule);
  if (!f) formulas.set(rule, (f = { name: rule.name, type: 'boolean', formula: rule.formula, formulaTreatBlanksAs: 'BlankAsBlank' }));
  return f;
}

/** A new record as its rules see it: with the values the org gives the fields it does not set (a checkbox, a picklist's default, its owner). */
function withDefaults(at: SaveCheck): StoredFields {
  const fields: StoredFields = new Map([...at.fields].map(([k, slot]) => [k, { ...slot }]));
  at.store.records.fillDefaults(at.describe, fields, runningUserId(at.ctx));
  return fields;
}

const errorField = (d: SObjectDescribe, rule: ValidationRule): string[] => (rule.field ? [findField(d, rule.field)?.name ?? rule.field] : []);

/** One error for each rule the row fails, in the order the mirror lists the rules: the org reports every one (case dml/142). */
export function validationErrors(at: SaveCheck): RowError[] {
  const rules = at.describe.validationRules;
  if (!rules?.length) return [];
  const record = fieldsSource(at.ctx, at.describe, at.insert ? withDefaults(at) : at.fields);
  // A new record has no saved values: PRIORVALUE reads its own, and nothing ISCHANGED.
  const prior = at.prior ? storedSource(at.ctx, at.prior) : record;
  const errors: RowError[] = [];
  for (const rule of rules) {
    const failed = evaluate(at.ctx, record, formulaOf(rule), 0, { prior, isNew: at.insert, what: `validation rule ${at.describe.name}.${rule.name}` });
    if (failed?.t === 'Boolean' && failed.v) errors.push({ code: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: rule.message, fields: errorField(at.describe, rule) });
  }
  return errors;
}
