// Checker: user overloads — which of a user class's methods or constructors a call takes, and keeping that choice for the interpreter (docs/explanation/design/language.md).

import type * as A from '@napex/parser';
import type { UserClass } from '../classes.ts';
import type { StaticType } from '../static-type.ts';
import type { Candidate, Ctx, Checker } from '../checker.ts';
import { chooseOverload, type Rank, type TypeView } from '../overload-rules.ts';
import { sameParams } from './declarations.ts';

type Named = Extract<StaticType, { kind: 'named' }>;

/** A type the checker knows all of: itself and every type argument. The overload rules see no other. */
interface Known extends Named {
  args: Known[];
}

const isKnown = (t: StaticType): t is Known => t.kind === 'named' && t.args.every(isKnown);
const knownOf = (t: StaticType): Known | undefined => (isKnown(t) ? t : undefined);

const bare = (name: string): string => name.toLowerCase().replace(/^\w+\./, '');

/** The checker's static types as the overload rules see them. 'maybe' wherever the checker's knowledge of a hierarchy has a gap. */
function staticView(ck: Checker): TypeView<Known> {
  return {
    // A user class is never the platform type or SObject of its name.
    name: (t) => (t.user ? `user:${t.name.toLowerCase()}` : bare(t.name)),
    args: (t) => t.args,
    sobject: (t) => !!t.sobject,
    subtype(a, b): Rank {
      const wanted = bare(b.name);
      if (a.user) {
        if (b.user) return ck.table.isSubtype(a.user, b.user) ? 'yes' : ck.table.interfacesKnown(a.user) ? 'no' : 'maybe';
        const base = ck.table.foreignBase(a.user);
        const native = base && ck.natives.findClass(base.name);
        if (native && ck.natives.typeNames(native).has(wanted)) return 'yes';
        return ck.table.lineage(a.user).some((c) => c.decl.implements.some((i) => bare(i.name) === wanted)) ? 'yes' : 'maybe';
      }
      if (b.user) return 'no';
      if (a.sobject) return wanted === 'sobject' ? 'yes' : b.sobject ? 'no' : 'maybe';
      const native = ck.natives.findClass(a.name);
      return native && ck.natives.typeNames(native).has(wanted) ? 'yes' : 'maybe';
    },
  };
}

/** A method or constructor that could take a call, with the class whose code declares it. */
type Overload = { m: A.MethodDecl | A.ConstructorDecl; owner: Candidate['owner'] };

/** The overload of `fits` (all of which can take the arguments) that the call takes; undefined when the checker cannot tell. */
function chosenOf<C extends Overload>(ck: Checker, fits: C[], args: StaticType[]): C | undefined {
  // An override, or the method an interface declares, is one overload: the nearest of a signature stands for it.
  const distinct = fits.filter((c, k) => !fits.slice(0, k).some((d) => c.owner && d.owner && sameParams(ck, c.m, c.owner, d.m, d.owner)));
  return chooseOverload(
    distinct,
    (c) => c.m.params.map((p) => knownOf(ck.resolveRef(p.type, c.owner))),
    args.map((a) => (a.kind === 'null' ? null : knownOf(a))),
    staticView(ck),
  );
}

/**
 * Keeps on the side, for this run, which declaration the call at `at` takes. The AST is shared between runs, so nothing is written on
 * it, and a call left undecided forgets what an earlier check chose.
 */
export function chooseAt<C extends Overload>(ck: Checker, at: A.Expr, fits: C[], args: StaticType[]): C | undefined {
  const chosen = fits.length ? chosenOf(ck, fits, args) : undefined;
  if (chosen) ck.choices.set(at, chosen.m);
  else ck.choices.delete(at);
  return chosen;
}

/** The constructor `new C(args)`, `this(args)` or `super(args)` takes. */
export function chooseConstructor(ck: Checker, cls: UserClass | undefined, args: StaticType[], at: A.Expr): void {
  const fits = (cls?.decl.constructors ?? []).filter(
    (c) => c.params.length === args.length && c.params.every((p, i) => ck.assignable(args[i]!, ck.resolveRef(p.type, cls)) !== 'no'),
  );
  chooseAt(ck, at, fits.map((m) => ({ m, owner: cls })), args);
}

/** `this(…)` or `super(…)` opening a constructor. */
export function constructorChain(ck: Checker, e: A.CtorCallExpr, args: StaticType[], ctx: Ctx): void {
  const owner = ctx.owner;
  chooseConstructor(ck, e.which === 'this' ? owner : owner && ck.table.superOf(owner), args, e);
}
