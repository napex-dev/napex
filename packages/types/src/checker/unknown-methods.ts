// Checker: unknown methods — whether Apex has no instance method of a name on a native class, which makes the call a compile error rather than a gap (docs/explanation/design/language.md).

import type * as A from '@napex/parser';
import type { NativeTypeInfo, NativeTypes } from '../checker.ts';

/** Every object has them, whether or not a class's page lists them. */
const EVERY_OBJECT = new Set(['equals', 'hashcode', 'tostring']);

/**
 * True when the class lists its documented method names and `call`'s name is
 * neither one of them nor built. Only the name counts: the docs lack some
 * overloads (`List.sort(Comparator)`).
 */
export function lacksMethod(natives: NativeTypes, native: NativeTypeInfo, call: A.CallExpr): boolean {
  const key = call.name.toLowerCase();
  // `record.Field.addError(...)` marks the record; the field's own type has no such method. On another String the org
  // refuses it with words of its own ("addError must be invoked on..."), which nothing here reports.
  if (EVERY_OBJECT.has(key) || (key === 'adderror' && native.name === 'String')) return false;
  const lineage = natives.lineage(native);
  return lineage.some((c) => c.documentedMethods) && !lineage.some((c) => c.instance.has(key) || c.statics.has(key) || c.documentedMethods?.has(key));
}
