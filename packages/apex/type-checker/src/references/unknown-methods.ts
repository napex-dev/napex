// Checker: unknown methods — whether Apex has no instance method of a name on a native class, which makes the call a compile error rather than a gap (docs/explanation/design/language.md).

import type * as A from '@napex/apex-parser';
import type { NativeTypeInfo, NativeTypes } from '../checker.ts';

const EVERY_OBJECT = new Set(['equals', 'hashcode', 'tostring']);

export function lacksMethod(natives: NativeTypes, native: NativeTypeInfo, call: A.CallExpr): boolean {
  const key = call.name.toLowerCase();
  if (EVERY_OBJECT.has(key) || (key === 'adderror' && native.name === 'String')) return false;
  const lineage = natives.lineage(native);
  return lineage.some((c) => c.documentedMethods) && !lineage.some((c) => c.instance.has(key) || c.statics.has(key) || c.documentedMethods?.has(key));
}
