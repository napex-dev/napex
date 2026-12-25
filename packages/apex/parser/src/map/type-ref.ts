// A type as written: its dotted name, its type arguments, and each `[]` as a List.
import type { TypeRefContext } from '@apexdevtools/apex-parser';
import type * as A from '../ast.ts';
import { listOf, type Mapper } from './mapper.ts';

export function mapTypeRef(mp: Mapper, ctx: TypeRefContext): A.TypeRef {
  const names = ctx.typeName_list();
  const last = names[names.length - 1];
  const argsCtx = last?.typeArguments();
  const loc = mp.loc(ctx);
  let type: A.TypeRef = {
    name: names.map((n) => (n.LIST() ?? n.SET() ?? n.MAP() ?? n.id()).getText()).join('.'),
    args: argsCtx ? argsCtx.typeList().typeRef_list().map((t) => mapTypeRef(mp, t)) : [],
    loc,
  };
  const dims = (ctx.arraySubscripts()?.getText().match(/\[/g) ?? []).length;
  for (let i = 0; i < dims; i++) type = listOf(type, loc);
  return type;
}
