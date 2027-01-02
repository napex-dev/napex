// Checker: user overloads — which of a user class's methods or constructors a call takes, and keeping that choice for the interpreter (docs/explanation/design/language.md).

import type * as A from '@napex/apex-parser';
import type { UserClass } from '../classes/classes.ts';
import { UNKNOWN, bareName, formatStatic, isNamed, type StaticType } from './static-type.ts';
import { hasUnknown, type Candidate, type Ctx, type Checker } from '../checker.ts';
import { storeRows } from '../database/results.ts';
import { argumentAssignable } from './typing.ts';
import { narrowsTrusted } from './narrowing.ts';
import { chooseOverload, takenAsWritten, takesAnyArgument, type Rank, type Subtype } from './overload-rules.ts';
import { EXCEPTION_CONSTRUCTORS, inheritsExceptionConstructors, sameParams } from '../classes/declarations.ts';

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

export function takesArgument(ck: Checker, written: A.Expr | undefined, arg: StaticType, param: StaticType): boolean {
  if (argumentAssignable(ck, arg, param) === 'no' || (isNamed(arg, 'Decimal') && isNamed(param, 'Double'))) return false;
  const unbound = arg.kind === 'named' && param.kind === 'named' && takesAnyArgument(arg, param);
  return !written || unbound || !narrowsTrusted(ck, written, arg, param);
}

export function chooseAt<C extends Overload>(ck: Checker, at: A.Expr, fits: C[], args: StaticType[]): C | undefined {
  const chosen = fits.length ? chosenOf(ck, fits, args) : undefined;
  if (chosen) {
    ck.choices.set(at, chosen.m);
    if ('args' in at) at.args.forEach((value, i) => storeRows(ck, value, ck.resolveRef(chosen.m.params[i]!.type, chosen.owner)));
  }
  else ck.choices.delete(at);
  return chosen;
}

export function chooseConstructor(ck: Checker, cls: UserClass | undefined, args: StaticType[], at: A.NewExpr | A.CtorCallExpr): boolean {
  const ctors = (cls?.decl.constructors ?? []).filter((c) => c.params.length === args.length);
  const assignable = ctors.filter((c) => c.params.every((p, i) => takesArgument(ck, at.args[i], args[i]!, ck.resolveRef(p.type, cls))));
  if (!cls || !inheritsExceptionConstructors(ck, cls)) {
    chooseAt(ck, at, assignable.map((m) => ({ m, owner: cls })), args);
    return assignable.length > 0;
  }
  const declared = ctors.filter((c) => ranksOf(ck, args, c.params.map((p) => ck.resolveRef(p.type, cls))).every((r) => r === 'yes'));
  const { ranked: inherited, sure } = rankInherited(ck, args, at.loc);
  if (!declared.length && sure.length > 1 && args.some((a) => a.kind === 'null')) reportAmbiguous(ck, args, at.loc);
  if (!declared.length && sure[0]) ck.choices.set(at, { kind: 'InheritedConstructor', signature: sure[0].sig });
  else chooseAt(ck, at, (declared.length ? declared : assignable).map((m) => ({ m, owner: cls })), args);
  return assignable.length > 0 || inherited.some((c) => !c.ranks.includes('no'));
}

const ranksOf = (ck: Checker, args: StaticType[], params: StaticType[]): Rank[] => params.map((p, i) => takenAsWritten(args[i]!, p, subtypes(ck)));

function rankInherited(ck: Checker, args: StaticType[], loc: A.Loc) {
  const ranked = EXCEPTION_CONSTRUCTORS.filter((sig) => sig.length === args.length).map((sig) => ({ sig, ranks: ranksOf(ck, args, sig.map((name) => ck.resolveRef({ name, args: [], loc }, undefined))) }));
  return { ranked, sure: ranked.filter((c) => c.ranks.every((r) => r === 'yes')) };
}

const reportAmbiguous = (ck: Checker, args: StaticType[], loc: A.Loc): void => ck.report(`Ambiguous method signature: void <init>(${args.map(formatStatic).join(', ')})`, loc);

const extendsException = (ck: Checker, cls: UserClass): boolean => !cls.stub && !ck.table.superOf(cls) && ck.table.foreignBase(cls)?.name.toLowerCase().replace(/^system\./, '') === 'exception';

function refuseHiddenConstructor(ck: Checker, args: StaticType[], loc: A.Loc): void {
  const { ranked, sure } = rankInherited(ck, args, loc);
  const sigs = (sure.length ? sure : ranked.filter((c) => !c.ranks.includes('no'))).map((c) => c.sig);
  if (!sigs.length) ck.report(`No constructor defined: void <init>(${args.map(formatStatic).join(', ')})`, loc);
  else if (sigs.length === 1) ck.report(`Method is not visible: void System.ApexBaseException.<init>(${sigs[0]!.join(', ')})`, loc);
  else if (args.some((a) => a.kind === 'null')) reportAmbiguous(ck, args, loc);
}

export function constructorChain(ck: Checker, e: A.CtorCallExpr, args: StaticType[], ctx: Ctx): void {
  const owner = ctx.owner;
  if (e.which === 'super' && owner && extendsException(ck, owner)) return refuseHiddenConstructor(ck, args, e.loc);
  const target = e.which === 'this' ? owner : owner && ck.table.superOf(owner);
  if (e.which === 'super' && owner && !target && !ck.table.foreignBase(owner)) return ck.report(`No super type defined: ${owner.name}`, e.loc);
  if (!chooseConstructor(ck, target, args, e) && target && (inheritsExceptionConstructors(ck, target) || args.length || target.decl.constructors.length)) {
    ck.report(`No constructor defined: void <init>(${args.map(formatStatic).join(', ')})`, e.loc);
  }
}
