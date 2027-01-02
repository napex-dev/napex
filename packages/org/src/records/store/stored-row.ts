// The row a save works on, as the platform layer and the save checks see it: its stored values by field name, what a save of one row carries, and what a stored row is built from.

import type { StoredFields } from './stored-record.ts';
import { findField, lowerName, temporalOf, type SObjectDescribe, type Value } from '@napex/apex-model';

export interface FieldError {
  code: string;
  message: string;
  fields: string[];
}

export function putField(fields: StoredFields, describe: SObjectDescribe, name: string, value: Value): void {
  fields.set(name.toLowerCase(), { name: findField(describe, name)!.name, value });
}

export const fieldValue = (fields: StoredFields, name: string): Value => fields.get(lowerName(name))?.value ?? null;

export const isTrue = (fields: StoredFields, name: string): boolean => fieldValue(fields, name)?.v === true;

export function integerField(fields: StoredFields, name: string): number | null {
  const value = fieldValue(fields, name);
  return value?.t === 'Integer' ? value.v : null;
}

export const temporalField = (fields: StoredFields, name: string): number | null => temporalOf(fieldValue(fields, name))?.key ?? null;

export function stringField(source: StoredFields | { fields: StoredFields }, name: string): string | null {
  const v = fieldValue(source instanceof Map ? source : source.fields, name);
  return v?.t === 'String' ? v.v : null;
}
