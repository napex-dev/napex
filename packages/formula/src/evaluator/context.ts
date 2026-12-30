import type { SchemaInput, SchemaMap } from './schema.ts';

export interface SfTime {
  timeInMillis: number;
}

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

export type FormulaValue = number | string | boolean | Date | SfTime | GeoLocation | null;

export type FormulaRecord = { [key: string]: FormulaValue | FormulaRecord };

export interface FormulaContext {
  record: FormulaRecord;
  globals?: Record<string, FormulaRecord>;
  priorRecord?: FormulaRecord;
  isNew?: boolean;
  isClone?: boolean;
}

export type FormulaReturnType = 'number' | 'string' | 'boolean' | 'date' | 'datetime' | 'time';

export interface EvaluationOptions {
  returnType?: FormulaReturnType;
  treatBlanksAsZeroes?: boolean;
  now?: Date;
  localDate?: (instant: Date) => Date;
  flow?: boolean;
  schema?: SchemaInput | SchemaMap;
}

export function isFormulaValue(v: unknown): v is FormulaValue {
  if (v === null || v === undefined) return true;
  if (typeof v !== 'object') return true;
  if (v instanceof Date) return true;
  if ('timeInMillis' in v) return true;
  if ('latitude' in v && 'longitude' in v) return true;
  return false;
}

export function isFormulaRecord(v: unknown): v is FormulaRecord {
  return !isFormulaValue(v) && typeof v === 'object';
}
