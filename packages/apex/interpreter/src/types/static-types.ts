// Interpreter: static types — the declared type of an expression, the checker's type value or, where it has none, what the source alone tells.

import type * as A from '@napex/apex-parser';
import { UNKNOWN, type Named, type StaticType, type UserClass } from '@napex/apex-type-checker';
import type { Build, Calling, CodeFrame } from '../program/scope.ts';
import { Program } from '../program/program.ts';
import { memberNamed } from '../program/names.ts';

export function staticType(program: Program, e: A.Expr, owner: UserClass | undefined, b: Build, script: CodeFrame | undefined): string | undefined {
  const checked = program.types.get(e);
  return checked?.kind === 'named' ? checked.name : writtenType(program, e, owner, b, script)?.name;
}

function writtenType(program: Program, e: A.Expr, owner: UserClass | undefined, b: Build, script: CodeFrame | undefined): A.TypeRef | undefined {
  if (e.kind === 'Literal') return e.type === 'Null' ? undefined : { name: e.type, args: [], loc: e.loc };
  if (e.kind === 'Name') return (b.names.lookup(e.name) ?? memberNamed(program, b, owner, e.name, script))?.type;
  if (e.kind === 'Cast') return e.type;
  return undefined;
}

export function declaredTypeOf(program: Program, expr: A.Expr, owner: UserClass | undefined, b: Build, script: CodeFrame | undefined): string | undefined {
  const type = staticType(program, expr, owner, b, script);
  return type?.toLowerCase().replace(/^system\./, '');
}

export function argumentTypes(program: Program, { site, owner, script }: Calling, resolve: (ref: A.TypeRef) => Named): StaticType[] {
  return site.exprs.map((e) => {
    const checked = program.types.get(e);
    if (checked?.kind === 'named' || checked?.kind === 'null') return checked;
    const written = writtenType(program, e, owner, site.b, script);
    return written ? resolve(written) : UNKNOWN;
  });
}
