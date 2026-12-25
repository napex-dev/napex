// Save check: required fields (cases dml/003, 018, 022, 143). A field the describe says may not be null, with no value or an empty string, refuses the save.

import { UNHELD } from '../../records/index.ts';
import type { FieldDescribe } from '@napex/apex-model';
import { unseen } from '../../access/index.ts';
import type { RowError } from '../order-of-execution/types.ts';
import type { SaveCheck } from './checked.ts';

function isRequired(at: SaveCheck, f: FieldDescribe): boolean {
  const filled = at.org.records.filledOnCreate(f) && (f.type === 'boolean' || !at.fields.has(f.name.toLowerCase()) || !!f.autoNumber);
  return !!f.createable && !f.nillable && !filled && !unseen(at.org, f);
}

export function requiredErrors(at: SaveCheck): RowError[] {
  const blank = (name: string) => {
    if (!at.set.has(name.toLowerCase()) && at.prior?.fields.get(name.toLowerCase())?.value === UNHELD) return false;
    const v = at.fields.get(name.toLowerCase())?.value ?? null;
    return v === null || (v.t === 'String' && v.v === '');
  };
  const missing = at.describe.fields.filter((f) => isRequired(at, f) && blank(f.name)).map((f) => f.name);
  return missing.length ? [{ code: 'REQUIRED_FIELD_MISSING', message: `Required fields are missing: [${missing.join(', ')}]`, fields: missing }] : [];
}
