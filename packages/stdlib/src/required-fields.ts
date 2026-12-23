// Save check: required fields (cases dml/003, 018, 022, 143). A field the describe says may not be null, with no value or an empty string, refuses the save.

import type { FieldDescribe } from '@napex/plugin-api';
import { unseen } from './describe-fields.ts';
import type { RowError } from './order-of-execution/index.ts';
import type { SaveCheck } from './save-checks.ts';

/**
 * A field the org requires on save (cases dml/003, 018, 022). One it fills on create is exempt only while the record leaves it out: a record that sets it to null
 * still lacks it (a required picklist with a default value, a record saved with it null: the org refuses).
 */
function isRequired(at: SaveCheck, f: FieldDescribe): boolean {
  const filled = at.store.records.filledOnCreate(f) && (f.type === 'boolean' || !at.fields.has(f.name.toLowerCase()) || !!f.autoNumber);
  return !!f.createable && !f.nillable && !filled && !unseen(at.ctx, f);
}

/** The row's missing required fields as one error, in the describe's order: the order the org lists them in (case dml/143). */
export function requiredErrors(at: SaveCheck): RowError[] {
  // An empty string is no value (case dml/143).
  const blank = (name: string) => {
    const v = at.fields.get(name.toLowerCase())?.value ?? null;
    return v === null || (v.t === 'String' && v.v === '');
  };
  const missing = at.describe.fields.filter((f) => isRequired(at, f) && blank(f.name)).map((f) => f.name);
  return missing.length ? [{ code: 'REQUIRED_FIELD_MISSING', message: `Required fields are missing: [${missing.join(', ')}]`, fields: missing }] : [];
}
