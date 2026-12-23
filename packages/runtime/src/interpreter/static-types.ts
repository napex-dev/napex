// Interpreter: static types — the declared type of an expression, the checker's or what the source alone tells.

import type * as A from '@napex/parser';
import { fieldApexType, findField } from '@napex/plugin-api';
import { formatStatic, type UserClass } from '@napex/types';
import type { Interpreter } from '../interpreter.ts';
import type { Build, CallSite } from './compiled.ts';
import { sobjectType } from './classes.ts';
import { memberAccess } from './names.ts';

/** A call being made: its argument expressions and the class whose code makes it. Undefined when the platform calls. */
export interface Calling {
  readonly site: CallSite;
  readonly owner: UserClass | undefined;
}

/**
 * The static type of an expression: the type checker's, else what the
 * runtime can tell on its own (literals, names, casts). undefined when
 * neither knows.
 */
export function staticType(rt: Interpreter, e: A.Expr, owner: UserClass | undefined, b: Build): string | undefined {
  const checked = rt.types.get(e);
  if (checked?.kind === 'named') return checked.name;
  if (e.kind === 'Literal') return e.type === 'Null' ? undefined : e.type;
  if (e.kind === 'Name') return (b.names.lookup(e.name) ?? memberAccess(rt, b, owner, e.name))?.type.name;
  if (e.kind === 'Cast') return e.type.name;
  return undefined;
}

/** The declared type of an operand, lowercase. A record's `Id` field has no static type yet; by its name it is an Id. */
export function declaredTypeOf(rt: Interpreter, expr: A.Expr, owner: UserClass | undefined, b: Build): string | undefined {
  const type = staticType(rt, expr, owner, b) ?? (expr.kind === 'Dot' && expr.name.toLowerCase() === 'id' ? 'Id' : undefined);
  return type?.toLowerCase().replace(/^system\./, '');
}

/** The static type of an expression with its type arguments, lowercase: `list<account>`. */
export function fullStaticType(rt: Interpreter, e: A.Expr, owner: UserClass | undefined, b: Build): string | undefined {
  // A cast of null has the type it is cast to (case types/043).
  if (e.kind === 'Cast' && e.value.kind === 'Literal' && e.value.value === null) {
    const spell = (t: A.TypeRef): string => (t.args.length ? `${t.name}<${t.args.map(spell).join(',')}>` : t.name);
    return spell(e.type).toLowerCase();
  }
  const checked = rt.types.get(e);
  // A record type keeps its `schema.` prefix, so a user class of the same name (`Schema.User` over a shadowing `User`) is not taken for it.
  if (checked?.kind === 'named' && checked.sobject && !checked.user && !checked.args.length) return `schema.${checked.name.toLowerCase()}`;
  if (checked?.kind === 'named') return formatStatic(checked).toLowerCase().replace(/\s/g, '');
  if (checked?.kind === 'null') return 'null';
  // An unchecked field can be null. Its describe still distinguishes Date from Datetime (types/041).
  if (e.kind === 'Dot') {
    const target = staticType(rt, e.target, owner, b);
    const describe = target && sobjectType(rt, target);
    const field = describe && findField(describe, e.name);
    if (field) return fieldApexType(field).toLowerCase();
  }
  return staticType(rt, e, owner, b)?.toLowerCase();
}

/** The static types of a call's arguments. */
export const argumentTypes = (rt: Interpreter, { site, owner }: Calling): (string | undefined)[] => site.exprs.map((e) => fullStaticType(rt, e, owner, site.b));
