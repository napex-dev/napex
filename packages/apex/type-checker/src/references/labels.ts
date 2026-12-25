// Checker: custom labels — `Label.X` and `System.Label.X` against the project's labels (cases labels/*).

import type * as A from '@napex/apex-parser';
import { named, type StaticType } from '../types/static-type.ts';
import { type Ctx, Checker } from '../checker.ts';
import { qualifiedName } from '../classes/qualified-name.ts';
import { namespaceOf, type UserClass } from '../classes/classes.ts';
import { leftmostIsValue } from '../walk/expressions.ts';

const LABEL = /^(?:system\.)?label\.(site\.[^.]+|[^.]+(?:\.[^.]+)?)$/i;

function hasNamespace(labels: ReadonlyMap<string, string> | undefined, key: string): boolean {
  const prefix = key.slice(0, key.indexOf('.') + 1).toLowerCase();
  for (const k of labels?.keys() ?? []) if (k.startsWith(prefix)) return true;
  return false;
}

export function writtenLabel(labels: ReadonlyMap<string, string> | undefined, qualified: string | null): string | undefined {
  const name = qualified ? LABEL.exec(qualified)?.[1] : undefined;
  if (!name || (name.includes('.') && !/^site\./i.test(name) && !hasNamespace(labels, name))) return undefined;
  return name;
}

export function labelKey(labels: ReadonlyMap<string, string>, name: string, from: UserClass | undefined): string {
  const ns = namespaceOf(from);
  const own = ns && `${ns}.${name}`.toLowerCase();
  return own && labels.has(own) ? own : name.toLowerCase();
}

function labelName(ck: Checker, e: A.Expr, ctx: Ctx): string | undefined {
  if (!ck.labels || e.kind !== 'Dot') return undefined;
  const name = writtenLabel(ck.labels, qualifiedName(e));
  return !name || leftmostIsValue(ck, e, ctx) || ck.table.lookup('Label', ctx.owner) ? undefined : name;
}

export function labelType(ck: Checker, e: A.Expr, ctx: Ctx): StaticType | undefined {
  const name = labelName(ck, e, ctx);
  if (name === undefined) return undefined;
  if (!ck.labels!.has(labelKey(ck.labels!, name, ctx.owner)) && !/^site\./i.test(name)) ck.report(`External string does not exist: ${name}`, e.loc);
  return named('String');
}

export function labelStore(ck: Checker, target: A.Expr, ctx: Ctx): void {
  const name = labelName(ck, target, ctx);
  if (name !== undefined) ck.report(`A value cannot be stored to ${name} in type System.Label`, target.loc);
}
