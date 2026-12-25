// Order of execution: a new record has its record type, its field defaults and its owner by the time its before-save flows and before triggers run (cases triggers/053, 059, 060, dml/350, 351, 359-362).

import type { FieldDescribe, SObjectDescribe } from '@napex/apex-model';
import { fillDescribeDefaults, literalDefault, runningUserId } from '../../records/index.ts';
import { defaultFormulaValue } from '../../formulas/index.ts';
import { fillMarkedDefaults, fillRecordType } from './record-type-defaults.ts';
import { sobject } from './rows.ts';
import type { Attempt, AttemptRow } from './types.ts';

const FORMULA_DEFAULTS = new WeakMap<SObjectDescribe, FieldDescribe[]>();

function formulaDefaults(d: SObjectDescribe): FieldDescribe[] {
  let out = FORMULA_DEFAULTS.get(d);
  if (!out) FORMULA_DEFAULTS.set(d, (out = d.fields.filter((f) => !f.formula && !f.calculated && !f.autoNumber && f.defaultValueFormula !== undefined && literalDefault(f) === undefined)));
  return out;
}

export function fillInsertDefaults(at: Attempt, rows: readonly AttemptRow[]): void {
  for (const row of rows) {
    if (row.kind !== 'insert' || !row.incoming) continue;
    const { fields } = sobject(row.incoming);
    const recordType = fillRecordType(at.host, at.describe, fields, row.filled?.get('recordtypeid')?.value);
    fillDescribeDefaults(at.describe, fields, runningUserId(at.host.run), true);
    for (const f of formulaDefaults(at.describe)) {
      if (fields.has(f.name.toLowerCase())) continue;
      const value = defaultFormulaValue(at.host.formulas, at.describe, f, recordType);
      if (value !== null) fields.set(f.name.toLowerCase(), { name: f.name, value });
    }
    fillMarkedDefaults(at.describe, fields, recordType);
  }
}
