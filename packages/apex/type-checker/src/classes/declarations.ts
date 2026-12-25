// Checker: declarations — classes, methods, overrides, interfaces, super constructors.

import type * as A from '@napex/apex-parser';
import { isStatic, type UserClass } from './classes.ts';
import { isNamed, sameStatic, type StaticType } from '../types/static-type.ts';
import { Scope, type Ctx, Checker, signature, typeRefText, hasUnknown } from '../checker.ts';
import { block } from '../walk/statements.ts';
import { sobjectDescribe } from '../database/soql.ts';
import { refuseSystemName } from '../types/typing.ts';

export function checkClass(ck: Checker, cls: UserClass, topLevel: boolean, inScript: boolean) {
  const d = cls.decl;
  if (inScript && d.typeKind === 'class' && d.modifiers.includes('virtual')) ck.report('classes are by default virtual', d.loc);
  if (!topLevel && d.typeKind === 'class') {
    for (const f of d.fields) if (isStatic(f)) ck.report('static can only be used on fields of a top level type', f.loc);
    for (const m of d.methods) if (isStatic(m)) ck.report('static can only be used on methods of a top level type', m.loc);
  }
  if (!topLevel) checkBatchableTopLevel(ck, cls);
  if (d.typeKind === 'class') {
    checkExceptionName(ck, cls);
    checkOverrides(ck, cls);
    checkInterfaces(ck, cls);
    checkSuperConstructor(ck, cls);
  }
  for (const f of [...d.fields, ...d.properties]) refuseSystemName(ck, f.type);
  for (const m of d.methods) if (m.returnType) refuseSystemName(ck, m.returnType);
  for (const init of d.initializers) {
    const ctx: Ctx = { owner: cls, instance: !init.static, scope: new Scope(null), scriptBody: false };
    if (init.kind === 'InitBlock') block(ck, init.body, ctx);
    else ck.expr(init.value, ctx);
  }
  for (const c of d.constructors) {
    const scope = new Scope(null);
    for (const p of c.params) scope.declare(p.name, ck.resolveRef(p.type, cls));
    block(ck, c.body, { owner: cls, instance: true, scope, scriptBody: false });
  }
  for (const m of d.methods) checkMethod(ck, m, cls);
  for (const p of d.properties) {
    const ctx = (): Ctx => ({ owner: cls, instance: !isStatic(p), scope: new Scope(null), scriptBody: false });
    if (p.getter?.body) block(ck, p.getter.body, ctx());
    if (p.setter?.body) {
      const c = ctx();
      c.scope.declare('value', ck.resolveRef(p.type, cls));
      block(ck, p.setter.body, c);
    }
  }
  for (const inner of cls.inner.values()) checkClass(ck, inner, false, false);
}

function checkExceptionName(ck: Checker, cls: UserClass) {
  const foreign = ck.table.foreignBase(cls);
  let base = foreign && ck.natives.findClass(foreign.name);
  if (foreign && !base) return;
  while (base && base.name !== 'Exception') base = base.superclass ? ck.natives.findClass(base.superclass) : undefined;
  const named = /exception$/i.test(cls.name);
  if (named && !base) ck.report(`Exception class must extend another Exception class: ${cls.name}`, cls.decl.loc);
  if (!named && base) ck.report(`Classes extending Exception must have a name ending in Exception: ${cls.name}`, cls.decl.loc);
}

function checkBatchableTopLevel(ck: Checker, cls: UserClass) {
  for (const i of cls.decl.implements) {
    if (ck.natives.findClass(i.name)?.name === 'Batchable') ck.report(`Only top-level classes can implement ${typeRefText(i)}`, i.loc);
  }
}

export function checkMethod(ck: Checker, m: A.MethodDecl, owner: UserClass | undefined) {
  if (!m.body) return;
  const scope = new Scope(null);
  for (const p of m.params) scope.declare(p.name, ck.resolveRef(p.type, owner));
  block(ck, m.body, { owner, instance: !!owner && !isStatic(m), scope, scriptBody: false });
}

function checkOverrides(ck: Checker, cls: UserClass) {
  const parent = ck.table.superOf(cls);
  if (!parent) return;
  for (const m of cls.decl.methods) {
    if (isStatic(m) || m.modifiers.includes('override')) continue;
    const overridden = ck.table
      .lineage(parent)
      .flatMap((s) => (s.methods.get(m.name.toLowerCase()) ?? []).map((sm) => ({ sm, s })))
      .find(
        ({ sm, s }) =>
          !sm.modifiers.includes('private') &&
          !(sm.modifiers.includes('abstract') && !['public', 'protected', 'global'].some((k) => sm.modifiers.includes(k))) &&
          ['virtual', 'abstract', 'override'].some((k) => sm.modifiers.includes(k)) &&
          sameParams(ck, m, cls, sm, s),
      );
    if (overridden) ck.report(`Method must use the override keyword: ${signature(m, cls.name)}`, m.loc);
  }
}

function checkInterfaces(ck: Checker, cls: UserClass) {
  if (cls.decl.modifiers.includes('abstract') || ck.table.foreignBase(cls)) return;
  const lineage = ck.table.lineage(cls);
  for (const iface of ck.table.interfaces(cls)) {
    for (const m of iface.decl.methods) {
      const done = lineage.some((c) => (c.methods.get(m.name.toLowerCase()) ?? []).some((cm) => implementsParams(ck, cm, c, m, iface)));
      if (!done) ck.report(`Class ${cls.name} must implement the method: ${qualifiedSignature(ck, m, iface)}`, cls.decl.loc);
    }
  }
}

function implementsParams(ck: Checker, impl: A.MethodDecl, implOwner: UserClass, decl: A.MethodDecl, declOwner: UserClass): boolean {
  if (impl.params.length !== decl.params.length) return false;
  return impl.params.every((p, i) => {
    const q = decl.params[i]!;
    const have = ck.resolveRef(p.type, implOwner);
    const want = ck.resolveRef(q.type, declOwner);
    return hasUnknown(have) || hasUnknown(want) ? typeRefText(p.type).toLowerCase() === typeRefText(q.type).toLowerCase() : accepts(ck, have, want, false);
  });
}

function accepts(ck: Checker, have: StaticType, want: StaticType, narrowerOk: boolean): boolean {
  if (sameStatic(have, want) || isNamed(have, 'Object')) return true;
  if (have.kind !== 'named' || want.kind !== 'named' || have.user || want.user) return false;
  const objectType = (t: StaticType) => t.kind === 'named' && !t.user && !!sobjectDescribe(ck, t.name);
  if (isNamed(have, 'SObject') && objectType(want)) return true;
  if (narrowerOk && isNamed(want, 'SObject') && objectType(have)) return true;
  const isList = have.name.toLowerCase() === 'list';
  return have.name === want.name && have.args.length === want.args.length && have.args.every((a, i) => accepts(ck, a, want.args[i]!, isList));
}

function qualifiedSignature(ck: Checker, m: A.MethodDecl, iface: UserClass): string {
  const ref = (t: A.TypeRef): string => {
    const native = ck.natives.findClass(t.name);
    const name = native?.namespace === 'Schema' ? `Schema.${native.name}` : t.name;
    return t.args.length ? `${name}<${t.args.map(ref).join(',')}>` : name;
  };
  return `${m.returnType ? ref(m.returnType) : 'void'} ${iface.name}.${m.name}(${m.params.map((p) => ref(p.type)).join(', ')})`;
}

function checkSuperConstructor(ck: Checker, cls: UserClass) {
  const parent = ck.table.superOf(cls);
  const ctors = parent?.decl.constructors ?? [];
  if (!parent || !ctors.length || ctors.some((c) => !c.params.length)) return;
  const message = `No default constructor available in super type: ${parent.name}`;
  if (!cls.decl.constructors.length) ck.report(message, cls.decl.loc);
  for (const c of cls.decl.constructors) {
    const first = c.body.stmts[0];
    if (!(first?.kind === 'ExprStmt' && first.expr.kind === 'CtorCall')) ck.report(message, c.loc);
  }
}

export function sameParams(ck: Checker, a: { params: A.Param[] }, aOwner: UserClass, b: { params: A.Param[] }, bOwner: UserClass): boolean {
  if (a.params.length !== b.params.length) return false;
  return a.params.every((p, i) => {
    const q = b.params[i]!;
    const x = ck.resolveRef(p.type, aOwner);
    const y = ck.resolveRef(q.type, bOwner);
    return hasUnknown(x) || hasUnknown(y) ? typeRefText(p.type).toLowerCase() === typeRefText(q.type).toLowerCase() : sameStatic(x, y);
  });
}
