// Checker: custom labels — `Label.X` and `System.Label.X` against the project's labels (cases labels/*).

import type * as A from '@napex/parser';
import { named, type StaticType } from '../static-type.ts';
import { type Ctx, Checker } from '../checker.ts';
import { qualifiedName } from '../qualified-name.ts';
import { labelKey } from '../namespaced.ts';
import { leftmostIsValue } from './expressions.ts';

/** Whether some label of the namespace exists: `Label.ns.X` is a package's label only then, so `Label.X.y` stays a member of the label. */
function hasNamespace(labels: ReadonlyMap<string, string>, key: string): boolean {
  const prefix = key.slice(0, key.indexOf('.') + 1).toLowerCase();
  for (const k of labels.keys()) if (k.startsWith(prefix)) return true;
  return false;
}

/** The label name when `e` is `Label.X`, `Label.ns.X` or `System.Label.X` and `Label` is not a variable or a class of the project. */
export function labelName(ck: Checker, e: A.Expr, ctx: Ctx): string | undefined {
  if (!ck.labels || e.kind !== 'Dot') return undefined;
  const qualified = qualifiedName(e);
  const m = qualified && /^(?:system\.)?label\.(site\.[^.]+|[^.]+(?:\.[^.]+)?)$/i.exec(qualified);
  if (!m || leftmostIsValue(ck, e, ctx) || ck.table.lookup('Label', ctx.owner)) return undefined;
  if (m[1]!.includes('.') && !/^site\./i.test(m[1]!) && !hasNamespace(ck.labels, m[1]!)) return undefined;
  return m[1];
}

/** The type of a label reference (a String); an unknown label is the org's compile error. */
export function labelType(ck: Checker, e: A.Expr, ctx: Ctx): StaticType | undefined {
  const name = labelName(ck, e, ctx);
  if (name === undefined) return undefined;
  // The platform ships more Site labels than the project knows the values of; the runtime names the one it lacks.
  if (!ck.labels!.has(labelKey(ck.labels!, name, ctx.owner)) && !/^site\./i.test(name)) ck.report(`External string does not exist: ${name}`, e.loc);
  return named('String');
}

/** A label is read-only: storing to one is a compile error. */
export function labelStore(ck: Checker, target: A.Expr, ctx: Ctx): void {
  const name = labelName(ck, target, ctx);
  if (name !== undefined) ck.report(`A value cannot be stored to ${name} in type System.Label`, target.loc);
}
