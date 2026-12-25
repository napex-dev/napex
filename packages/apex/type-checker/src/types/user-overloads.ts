// Checker: user overloads — which of a user class's methods or constructors a call takes, and keeping that choice for the interpreter (docs/explanation/design/language.md).

import type * as A from '@napex/apex-parser';
import type { UserClass } from '../classes/classes.ts';
import { UNKNOWN, bareName, type StaticType } from './static-type.ts';
import { hasUnknown, type Candidate, type Ctx, type Checker } from '../checker.ts';
import { chooseOverload, type Subtype } from './overload-rules.ts';
import { sameParams } from '../classes/declarations.ts';

const known = (t: StaticType): StaticType => (t.kind === 'void' || hasUnknown(t) ? UNKNOWN : t);

function subtypes(ck: Checker): Subtype {
  return (a, b) => {
    const wanted = bareName(b).toLowerCase();
    if (a.user) {
      if (b.user) return ck.table.isSubtype(a.user, b.user) ? 'yes' : ck.table.interfacesKnown(a.user) ? 'no' : 'maybe';
      const base = ck.table.foreignBase(a.user);
      const native = base && ck.natives.findClass(base.name);
      if (native && ck.natives.typeNames(native).has(wanted)) return 'yes';
      return ck.table.lineage(a.user).some((c) => c.decl.implements.some((i) => i.name.toLowerCase().replace(/^\w+\./, '') === wanted)) ? 'yes' : 'maybe';
    }
    if (b.user) return 'no';
    if (a.sobject) return wanted === 'sobject' ? 'yes' : b.sobject ? 'no' : 'maybe';
    const native = ck.natives.findClass(a.name);
    return native && ck.natives.typeNames(native).has(wanted) ? 'yes' : 'maybe';
  };
}

type Overload = { m: A.MethodDecl | A.ConstructorDecl; owner: Candidate['owner'] };

function chosenOf<C extends Overload>(ck: Checker, fits: C[], args: StaticType[]): C | undefined {
  const distinct = fits.filter((c, k) => !fits.slice(0, k).some((d) => c.owner && d.owner && sameParams(ck, c.m, c.owner, d.m, d.owner)));
  return chooseOverload(
    distinct,
    (c) => c.m.params.map((p) => known(ck.resolveRef(p.type, c.owner))),
    args.map(known),
    subtypes(ck),
  );
}

export function chooseAt<C extends Overload>(ck: Checker, at: A.Expr, fits: C[], args: StaticType[]): C | undefined {
  const chosen = fits.length ? chosenOf(ck, fits, args) : undefined;
  if (chosen) ck.choices.set(at, chosen.m);
  else ck.choices.delete(at);
  return chosen;
}

export function chooseConstructor(ck: Checker, cls: UserClass | undefined, args: StaticType[], at: A.Expr): void {
  const fits = (cls?.decl.constructors ?? []).filter(
    (c) => c.params.length === args.length && c.params.every((p, i) => ck.assignable(args[i]!, ck.resolveRef(p.type, cls)) !== 'no'),
  );
  chooseAt(ck, at, fits.map((m) => ({ m, owner: cls })), args);
}

export function constructorChain(ck: Checker, e: A.CtorCallExpr, args: StaticType[], ctx: Ctx): void {
  const owner = ctx.owner;
  chooseConstructor(ck, e.which === 'this' ? owner : owner && ck.table.superOf(owner), args, e);
}
