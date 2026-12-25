// What DescribeFieldResult.getDefaultValue answers: the value the schema states, and null for a default that is a formula (cases describe/*).

import { Decimal, NotImplementedError, boolean, decimal, string, type FieldDescribe, type SourceLoc, type Value } from '@napex/apex-model';
import { defaultReadsRecordType } from './formula.ts';

export function describedDefault(sobject: string, field: FieldDescribe, loc: SourceLoc): Value {
  if (field.defaultValueFormula !== undefined && (field.type !== 'picklist' || defaultReadsRecordType(field))) return null;
  if (field.defaultValueFormula !== undefined) throw new NotImplementedError(`the default value of ${sobject}.${field.name}, a formula`, loc);
  const flagged = field.type === 'picklist' && field.custom ? field.picklist?.find((p) => p.default)?.value : undefined;
  if (flagged !== undefined) return string(flagged);
  const v = field.defaultValue;
  if (v === undefined) return field.type === 'boolean' ? boolean(false) : null;
  return typeof v === 'boolean' ? boolean(v) : typeof v === 'number' ? decimal(Decimal.fromDouble(v)) : string(v);
}
