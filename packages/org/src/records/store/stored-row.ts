// The row a save works on, as the platform layer and the save checks see it: its stored values by field name, what a save of one row carries, and what a stored row is built from.

import type { StoredFields } from './stored-record.ts';
import { findField, lowerName, type SObjectDescribe, type Value } from '@napex/apex-model';

export interface FieldError {
  code: string;
  message: string;
  fields: string[];
}

export function putField(fields: StoredFields, describe: SObjectDescribe, name: string, value: Value): void {
  fields.set(name.toLowerCase(), { name: findField(describe, name)!.name, value });
}

export function stringField(source: StoredFields | { fields: StoredFields }, name: string): string | null {
  const fields = source instanceof Map ? source : source.fields;
  const v = fields.get(lowerName(name))?.value;
  return v?.t === 'String' ? v.v : null;
}
