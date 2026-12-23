// Order of execution: a new record has its record type, its field defaults and its owner by the time its before-save flows and before triggers run (cases triggers/053, 059, 060, dml/350, 351, 359-362).

import type { FieldDescribe, SObjectDescribe } from '@napex/plugin-api';
import { fillDescribeDefaults, literalDefault } from '../system-fields.ts';
import { defaultFormulaValue } from '../formula.ts';
import { runningUserId } from '../userinfo.ts';
import { fillMarkedDefaults, fillRecordType } from './record-type-defaults.ts';
import { sobject } from './rows.ts';
import type { Attempt, AttemptRow } from './types.ts';

const FORMULA_DEFAULTS = new WeakMap<SObjectDescribe, FieldDescribe[]>();

/** The fields of an object whose default is a formula to evaluate, worked out once. */
function formulaDefaults(d: SObjectDescribe): FieldDescribe[] {
  let out = FORMULA_DEFAULTS.get(d);
  if (!out) FORMULA_DEFAULTS.set(d, (out = d.fields.filter((f) => !f.formula && !f.calculated && !f.autoNumber && f.defaultValueFormula !== undefined && literalDefault(f) === undefined)));
  return out;
}

/**
 * The trigger copy of each inserted row takes the defaults of the fields it leaves out (a picklist's, a literal text or number, a formula such as
 * `Today()`, a checkbox's false) and the running user as owner. The caller's record keeps its null; a checkbox set to null stays null until the
 * flows and triggers are done (case triggers/049).
 *
 * The record type comes first, as a default may read `$RecordType`, and the picklist values it marks as default last: a field's own default wins (case dml/359).
 * A row is filled once, by whichever phase comes first. A trigger that changes the record type does not move the defaults (case dml/362).
 */
export function fillInsertDefaults(at: Attempt, rows: readonly AttemptRow[]): void {
  for (const row of rows) {
    if (row.kind !== 'insert' || !row.incoming || row.defaulted) continue;
    row.defaulted = true;
    const { fields } = sobject(row.incoming);
    const recordType = fillRecordType(at.describe, fields, row.filled?.get('recordtypeid')?.value);
    fillDescribeDefaults(at.describe, fields, runningUserId(at.ctx), true);
    for (const f of formulaDefaults(at.describe)) {
      if (fields.has(f.name.toLowerCase())) continue;
      const value = defaultFormulaValue(at.ctx, at.describe, f, recordType);
      if (value !== null) fields.set(f.name.toLowerCase(), { name: f.name, value });
    }
    fillMarkedDefaults(at.describe, fields, recordType);
  }
}
