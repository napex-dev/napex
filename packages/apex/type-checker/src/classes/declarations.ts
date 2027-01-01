// Checker: declarations — classes, methods, overrides, interfaces, super constructors.

import type * as A from '@napex/apex-parser';
import { isStatic, type UserClass } from './classes.ts';
import { VOID, formatStatic, isNamed, named, sameStatic, type StaticType } from '../types/static-type.ts';
import { Scope, type Ctx, Checker, signature, typeRefText, hasUnknown } from '../checker.ts';
import { block, exits, initialValue } from '../walk/statements.ts';
import { erasedArguments, isWrittenWithRefusedSystem, refuseSystemName } from '../types/typing.ts';
import { refuseReservedMembers } from './reserved-names.ts';
import { DECLARATION, rankOf } from './problem-order.ts';
import { modifierProblems, type Declaration } from './modifiers.ts';
import { checkAnnotations, gapOnUncheckedList } from './annotations.ts';
import { checkHierarchy } from './hierarchy.ts';
import { covers, mayBeObject } from './return-types.ts';
import { platformInterface, platformMethods, takesTypeArgument } from './platform-interfaces.ts';

export function checkClass(ck: Checker, cls: UserClass, topLevel: boolean, inScript: boolean) {
  if (cls.outer) checkOneClass(ck, cls, topLevel, inScript);
  else ck.bodiesAfterDeclarations(() => checkOneClass(ck, cls, topLevel, inScript));
}

function checkOneClass(ck: Checker, cls: UserClass, topLevel: boolean, inScript: boolean) {
  const d = cls.decl;
  ck.rankFrom(rankOf('rest', cls));
  refuseReservedMembers(ck, d, rankOf('value', cls));
  if (inScript && d.typeKind === 'class' && d.modifiers.includes('virtual')) ck.report('classes are by default virtual', d.loc);
  if (inScript && !topLevel && d.typeKind === 'class') {
    for (const f of d.fields) if (isStatic(f)) ck.report('static can only be used on fields of a top level type', f.loc, DECLARATION);
    for (const m of d.methods) if (isStatic(m)) ck.report('static can only be used on methods of a top level type', m.loc, DECLARATION);
  }
  if (!topLevel) checkBatchableTopLevel(ck, cls);
  if (d.typeKind === 'class') {
    checkExceptionName(ck, cls);
    checkRedeclaredExceptionConstructors(ck, cls);
    ck.ranked(DECLARATION, () => {
      if (!inScript) ck.structural(() => checkHierarchy(ck, cls, typeRefText));
      if (!cls.stub) checkRepeatedNames(ck, cls);
      checkDuplicates(ck, cls);
      ck.structural(() => {
        checkOverrides(ck, cls, inScript);
        checkExceptionOverrides(ck, cls);
        checkAbstractMethods(ck, cls);
        checkInterfaces(ck, cls);
      });
    });
    checkSuperConstructor(ck, cls);
  } else if (d.typeKind === 'interface') {
    ck.ranked(DECLARATION, () =>
      ck.structural(() => {
        checkHierarchy(ck, cls, typeRefText);
        checkDuplicates(ck, cls);
        checkInterfaceToString(ck, cls);
        checkInheritedReturns(ck, cls);
      }),
    );
  }
  if (d.typeKind === 'enum' && !cls.stub) ck.ranked(DECLARATION, () => checkRepeatedConstants(ck, cls));
  if (!inScript && !cls.stub) ck.ranked(DECLARATION, () => checkModifiers(ck, cls));
  if (cls.stub) gapOnUncheckedList(cls.decl);
  for (const f of [...d.fields, ...d.properties]) refuseSystemName(ck, f.type);
  for (const m of d.methods) if (m.returnType) refuseSystemName(ck, m.returnType);
  ck.ranked(rankOf('accessor', cls), () => checkAccessors(ck, cls));
  for (const init of d.initializers) {
    const ctx: Ctx = { owner: cls, instance: !init.static, scope: new Scope(null), scriptBody: false, returns: init.static ? VOID : 'initializer' };
    ck.ranked(rankOf(init.static ? 'rest' : 'value', cls), () => {
      if (init.kind === 'InitBlock') block(ck, init.body, { ...ctx, initializing: init.loc });
      else initialValue(ck, init.value, ck.resolveRef(cls.fields.get(init.name.toLowerCase())!.type, cls), init.loc, { ...ctx, initializing: init.loc });
    });
  }
  for (const c of d.constructors) {
    const scope = new Scope(null);
    for (const p of c.params) scope.declare(p.name, ck.resolveRef(p.type, cls));
    const first = c.body.stmts[0];
    block(ck, c.body, { owner: cls, instance: true, scope, scriptBody: false, returns: 'constructor', chain: first && leadingExpr(first) });
  }
  for (const m of d.methods) checkMethod(ck, m, cls);
  for (const nested of cls.inner.values()) checkClass(ck, nested, false, false);
}

function leadingExpr(s: A.Stmt): A.Expr | undefined {
  if (s.kind === 'ExprStmt') return s.expr;
  const inner = s.kind === 'Block' ? s.stmts[0] : s.kind === 'If' ? s.then : undefined;
  return inner && leadingExpr(inner);
}

function checkAccessors(ck: Checker, cls: UserClass) {
  for (const p of cls.decl.properties) {
    const ctx = (returns: StaticType): Ctx => ({ owner: cls, instance: !isStatic(p), scope: new Scope(null), scriptBody: false, returns, accessor: true });
    if (p.getter?.body) {
      const type = ck.resolveRef(p.type, cls);
      if (!exits(p.getter.body)) ck.report(`Missing return statement required return type: ${formatStatic(type)}`, p.loc);
      block(ck, p.getter.body, ctx(type));
    }
    if (p.setter?.body) {
      const c = ctx(VOID);
      c.scope.declare('value', ck.resolveRef(p.type, cls));
      block(ck, p.setter.body, c);
    }
  }
}

const PLURAL = { class: 'classes', interface: 'interfaces', enum: 'enums' } as const;

function checkModifiers(ck: Checker, cls: UserClass) {
  const d = cls.decl;
  const top = topOf(cls);
  const refuse = (declared: Omit<Declaration, 'top'>, loc: A.Loc, field?: A.FieldDecl) => {
    checkAnnotations(ck, cls, { ...declared, ...(field && { field }) }, loc);
    for (const p of modifierProblems({ ...declared, apiVersion: cls.apiVersion, ...(cls.outer && { top: top.decl }) })) ck.report(p.message, p.ofTop ? top.decl.loc : loc);
  };
  refuse({ kind: PLURAL[d.typeKind], modifiers: d.modifiers, annotations: d.annotations, nested: !!cls.outer, constants: d.enumConstants.length }, d.loc);
  if (!cls.outer && !d.modifiers.some((m) => ['public', 'global', 'webservice'].includes(m)) && !d.annotations.some((a) => a.name.toLowerCase() === 'istest')) ck.report('Top-level type must have public or global visibility', d.loc);
  if (d.typeKind !== 'class') return;
  const params = (list: A.Param[]) => {
    for (const p of list) if (p.modifiers) refuse({ kind: 'parameters', modifiers: p.modifiers, annotations: p.annotations }, p.loc);
  };
  for (const f of d.fields) refuse({ kind: 'fields', modifiers: f.modifiers, annotations: f.annotations, nested: !!cls.outer, owner: d }, f.loc, f);
  for (const f of d.properties) {
    refuse({ kind: 'properties', modifiers: f.modifiers, annotations: f.annotations, nested: !!cls.outer, owner: d }, f.loc);
    if (f.modifiers.includes('abstract')) for (const accessor of [f.getter, f.setter]) if (accessor) ck.report('Abstract methods cannot have a body', f.loc);
  }
  for (const c of d.constructors) {
    refuse({ kind: 'constructors', modifiers: c.modifiers, annotations: c.annotations, owner: d }, c.loc);
    if (c.modifiers.includes('abstract')) ck.report('Abstract methods cannot have a body', c.loc);
    params(c.params);
  }
  for (const m of d.methods) {
    const loc = { ...m.loc, line: m.nameLine };
    const overrides = m.modifiers.includes('override');
    refuse({ kind: 'methods', modifiers: m.modifiers, annotations: m.annotations, nested: !!cls.outer, owner: d, takesParameters: m.params.length > 0, returnsVoid: !m.returnType }, loc);
    const abstract = m.modifiers.includes('abstract');
    if (abstract && m.body && !overrides) ck.report('Abstract methods cannot have a body', loc);
    if (!abstract && !(overrides && !isStatic(m)) && !m.body) {
      ck.report('Method must have a body', loc);
      refuseMissingReturn(ck, m, cls, false);
    }
    params(m.params);
  }
}

type Declared = { name: string; returns?: A.TypeRef | null; params: A.Param[]; loc: A.Loc; setsUp?: boolean };

function checkRepeatedNames(ck: Checker, cls: UserClass) {
  const d = cls.decl;
  const fields = new Map<string, boolean>();
  for (const f of [...d.fields, ...d.properties].sort((a, b) => a.loc.line - b.loc.line || a.loc.col - b.loc.col)) {
    const key = f.name.toLowerCase();
    const instanceOnly = fields.get(key);
    if (instanceOnly !== undefined && !(instanceOnly && isStatic(f))) ck.report(`Duplicate field: ${f.name}`, f.loc);
    fields.set(key, (instanceOnly ?? true) && !isStatic(f));
  }
  const types = new Set([cls.name.toLowerCase()]);
  for (const c of d.classes) {
    const name = c.name.toLowerCase();
    if (cls.outer) ck.report('Inner types are not allowed to have inner types', c.loc);
    else if (types.has(name)) ck.report(`Type name already in use: ${name === cls.name.toLowerCase() ? cls.name : `${cls.name}.${c.name}`}`, c.loc);
    types.add(name);
  }
  for (const c of d.constructors) if (c.name.toLowerCase() !== d.name.toLowerCase()) ck.report(`Invalid constructor name: ${c.name}`, c.loc);
}

function checkRepeatedConstants(ck: Checker, cls: UserClass) {
  const seen = new Set<string>();
  for (const c of cls.decl.enumConstants) {
    if (seen.has(c.name.toLowerCase())) ck.report(`Duplicate field: ${c.name}`, c.loc);
    seen.add(c.name.toLowerCase());
  }
}

function checkRepeatedParameters(ck: Checker, cls: UserClass) {
  for (const m of [...cls.decl.constructors, ...cls.decl.methods]) {
    const seen = new Set<string>();
    for (const p of m.params) {
      if (seen.has(p.name.toLowerCase())) ck.report(`Duplicate variable: ${p.name}`, m.loc);
      seen.add(p.name.toLowerCase());
    }
  }
}

function checkDuplicates(ck: Checker, cls: UserClass) {
  if (cls.stub) return;
  checkRepeatedParameters(ck, cls);
  const declared: Declared[] = [...cls.decl.constructors.map((c) => ({ name: '<init>', params: c.params, loc: c.loc })), ...cls.decl.methods.map((m) => ({ name: m.name, returns: m.returnType, params: m.params, loc: m.loc, setsUp: annotated(m, 'testsetup') }))];
  const repeated = new Set<Declared>();
  const alike = new Map<string, Declared[]>();
  for (const d of declared) {
    const key = `${d.name.toLowerCase()}/${d.params.length}`;
    alike.set(key, [...(alike.get(key) ?? []), d]);
  }
  const shown = (ref: A.TypeRef, seenAs: (t: StaticType) => StaticType = (t) => t): string => {
    const t = ck.resolveRef(ref, cls);
    return hasUnknown(t) ? typeRefText(ref) : formatStatic(seenAs(t));
  };
  for (const group of alike.values()) {
    if (group.length < 2) continue;
    const seen = new Set<string>();
    for (const d of group) {
      const key = d.params.map((p) => shown(p.type, erasedArguments)).join().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        continue;
      }
      repeated.add(d);
      ck.report(`Method already defined: ${d.name} ${d.returns ? shown(d.returns) : 'void'} ${cls.name}.${d.name}(${d.params.map((p) => shown(p.type)).join(', ')}) from the type ${cls.name}`, d.loc);
    }
  }
  checkTestSetups(ck, cls, declared.filter((d) => d.setsUp && !repeated.has(d)).length);
}

const ONE_TEST_SETUP_SINCE = 39;

function checkTestSetups(ck: Checker, cls: UserClass, setups: number) {
  if (setups > 1 && (cls.apiVersion ?? ONE_TEST_SETUP_SINCE) >= ONE_TEST_SETUP_SINCE) ck.report('Only one method per type can be defined with: TestSetup', cls.decl.loc);
  if (!setups) return;
  const seesAllData = (d: { annotations: A.Annotation[] }) => d.annotations.some((a) => a.name.toLowerCase() === 'istest' && a.params.seealldata?.toLowerCase() === 'true');
  if (seesAllData(topOf(cls).decl)) ck.report('Test class cannot be annotated with @isTest(SeeAllData=true)', cls.decl.loc);
  if (cls.decl.methods.some(seesAllData)) ck.report('Test class containing a test setup method cannot have any methods annotated with @isTest(SeeAllData=true)', cls.decl.loc);
}

export const EXCEPTION_CONSTRUCTORS: readonly (readonly string[])[] = [[], ['String'], ['Exception'], ['String', 'Exception']];

export function exceptionBase(ck: Checker, cls: UserClass) {
  const foreign = ck.table.foreignBase(cls);
  let base = foreign && ck.natives.findClass(foreign.name);
  while (base && base.name !== 'Exception') base = base.superclass ? ck.natives.findClass(base.superclass) : undefined;
  return base;
}

export const inheritsExceptionConstructors = (ck: Checker, cls: UserClass): boolean => !cls.stub && !!exceptionBase(ck, cls);

function checkRedeclaredExceptionConstructors(ck: Checker, cls: UserClass) {
  if (!inheritsExceptionConstructors(ck, cls)) return;
  for (const c of cls.decl.constructors) {
    const types = c.params.map((p) => ck.resolveRef(p.type, cls));
    const taken = EXCEPTION_CONSTRUCTORS.find((sig) => sig.length === types.length && sig.every((name, i) => !(types[i]!.kind === 'named' && types[i]!.user) && isNamed(types[i]!, name)));
    if (taken) ck.report(`System exception constructor already defined: void <init>(${taken.join(', ')})`, c.loc);
  }
}

function checkExceptionName(ck: Checker, cls: UserClass) {
  const foreign = ck.table.foreignBase(cls);
  if (foreign && !ck.natives.findClass(foreign.name)) return;
  const base = exceptionBase(ck, cls);
  const named = /exception$/i.test(cls.name);
  if (named && !base) ck.report(`Exception class must extend another Exception class: ${cls.name}`, cls.decl.loc);
  if (!named && base) ck.report(`Classes extending Exception must have a name ending in Exception: ${cls.name}`, cls.decl.loc);
}

function checkBatchableTopLevel(ck: Checker, cls: UserClass) {
  for (const i of cls.decl.implements) {
    if (ck.natives.findClass(i.name)?.name === 'Batchable') ck.report(`Only top-level classes can implement ${typeRefText(i)}`, i.loc);
    if (platformInterface(i)?.name === 'Messaging.InboundEmailHandler') ck.report('Only top-level classes can implement InboundEmailHandler', i.loc);
  }
}

function refuseMissingReturn(ck: Checker, m: A.MethodDecl, owner: UserClass, returns: boolean) {
  if (returns || !m.returnType || m.returnType.name === 'void') return;
  ck.report(`Missing return statement required return type: ${formatStatic(ck.resolveRef(m.returnType, owner))}`, { ...m.loc, line: m.nameLine });
}

export function checkMethod(ck: Checker, m: A.MethodDecl, owner: UserClass | undefined) {
  if (!m.body) return;
  if (owner) refuseMissingReturn(ck, m, owner, exits(m.body));
  const scope = new Scope(null);
  for (const p of m.params) scope.declare(p.name, ck.resolveRef(p.type, owner));
  const returns = m.returnType ? ck.resolveRef(m.returnType, owner) : VOID;
  block(ck, m.body, { owner, instance: !!owner && !isStatic(m), scope, scriptBody: false, returns });
}

type Inherited = { method: A.MethodDecl; owner: UserClass };

const isVirtual = (m: A.MethodDecl) => ['virtual', 'abstract', 'override'].some((k) => m.modifiers.includes(k));

const visibilityOf = (m: A.MethodDecl) => (m.modifiers.some((k) => k === 'public' || k === 'global') ? 2 : m.modifiers.includes('protected') ? 1 : 0);

const topOf = (cls: UserClass): UserClass => (cls.outer ? topOf(cls.outer) : cls);

const visibleTo = (cls: UserClass, { method, owner }: Inherited) =>
  topOf(cls) === topOf(owner) || !(method.modifiers.includes('private') || (method.modifiers.includes('abstract') && !visibilityOf(method)));

function inheritedMethod(ck: Checker, m: A.MethodDecl, cls: UserClass): Inherited | undefined {
  const parent = ck.table.superOf(cls);
  if (!parent) return undefined;
  for (const owner of ck.table.lineage(parent)) {
    if (owner === cls) return undefined;
    const method = (owner.methods.get(m.name.toLowerCase()) ?? []).find((sm) => sameParams(ck, m, cls, sm, owner));
    if (!method || !(visibleTo(cls, { method, owner }) || testOverrides(m, cls, method))) continue;
    if (!method.modifiers.includes('override') || overridesSomething(ck, method, owner)) return { method, owner };
  }
  return undefined;
}

const annotated = (d: { annotations: A.Annotation[] }, name: string) => d.annotations.some((a) => a.name.toLowerCase() === name);

const testOverrides = (m: A.MethodDecl, cls: UserClass, inherited: A.MethodDecl) => m.modifiers.includes('override') && annotated(inherited, 'testvisible') && annotated(topOf(cls).decl, 'istest');

const overridesSomething = (ck: Checker, m: A.MethodDecl, cls: UserClass): boolean => !!inheritedMethod(ck, m, cls) || (objectReturn(ck, m, cls) ?? '') !== '' || !!ck.table.foreignBase(cls);

function objectReturn(ck: Checker, m: A.MethodDecl, cls: UserClass): 'String' | 'Integer' | undefined {
  const key = m.name.toLowerCase();
  if (m.params.length) return undefined;
  if (key === 'tostring') return 'String';
  return key === 'hashcode' && m.returnType && isNamed(ck.resolveRef(m.returnType, cls), 'Integer') ? 'Integer' : undefined;
}

function checkOverrides(ck: Checker, cls: UserClass, inScript: boolean) {
  const foreign = !!ck.table.foreignBase(cls);
  for (const m of cls.decl.methods) {
    const loc = { ...m.loc, line: m.nameLine };
    const overrides = m.modifiers.includes('override');
    const inherited = inheritedMethod(ck, m, cls);
    const nothing = () => ck.report(`@Override specified for non-overriding method: ${signature(m, cls.name)}`, loc);
    const mustOverride = () => ck.report(`Method must use the override keyword: ${signature(m, cls.name)}`, loc);
    const reduced = () => ck.report(`Cannot reduce the visibility of method: ${signature(m, cls.name)}`, loc);
    const returning = (expected: StaticType, from: UserClass) => {
      const returns = m.returnType ? ck.resolveRef(m.returnType, cls) : VOID;
      if (!hasUnknown(returns) && !hasUnknown(expected) && !sameStatic(returns, expected)) ck.report(`Method return types clash: ${formatStatic(returns)} vs ${formatStatic(expected)} from the type ${from.name}`, loc);
    };
    if (inherited) {
      const { method, owner } = inherited;
      if (isStatic(method)) {
        if (isStatic(m)) continue;
        ck.report(`Cannot override static method: ${signature(method, owner.name)} with ${signature(m, cls.name)}`, cls.decl.loc);
        if (overrides) nothing();
      } else if (isStatic(m)) continue;
      else if (!isVirtual(method) && !inScript) ck.report(`Non-virtual, non-abstract methods cannot be overridden: ${signature(m, cls.name)}`, loc);
      else if (!isVirtual(method)) continue;
      else if (!overrides) mustOverride();
      else if (visibilityOf(m) < visibilityOf(method)) reduced();
      else returning(method.returnType ? ck.resolveRef(method.returnType, owner) : VOID, cls);
    } else if (!foreign && !isStatic(m)) {
      const object = objectReturn(ck, m, cls);
      if (object === 'String') {
        if (!overrides) mustOverride();
        else if (visibilityOf(m) < 2) reduced();
        else returning(named('String'), cls);
      } else if (overrides && !object) nothing();
    }
  }
}

function checkAbstractMethods(ck: Checker, cls: UserClass) {
  if (cls.decl.modifiers.includes('abstract')) return;
  const [, ...ancestors] = ck.table.lineage(cls);
  for (const [depth, owner] of ancestors.entries()) {
    for (const method of owner.decl.methods) {
      if (!method.modifiers.includes('abstract') || !owner.decl.modifiers.includes('abstract') || !visibleTo(cls, { method, owner })) continue;
      const implemented = [cls, ...ancestors.slice(0, depth)].some((c) =>
        (c.methods.get(method.name.toLowerCase()) ?? []).some((m) => !isStatic(m) && m.modifiers.includes('override') && visibilityOf(m) >= visibilityOf(method) && sameParams(ck, m, c, method, owner)),
      );
      if (!implemented) ck.report(`Class ${cls.name} must implement the abstract method: ${signature(method, owner.name)}`, { ...method.loc, line: method.nameLine });
    }
  }
}

function checkExceptionOverrides(ck: Checker, cls: UserClass) {
  const exception = exceptionBase(ck, cls);
  if (!exception) return;
  const parent = ck.table.superOf(cls);
  for (const m of cls.decl.methods) {
    const key = m.name.toLowerCase();
    const declared = exception.instance.get(key);
    if (isStatic(m) || !declared) continue;
    const overrides = m.modifiers.includes('override');
    const miswritten = m.params.some((p) => isWrittenWithRefusedSystem(p.type));
    const params = m.params.map((p) => (miswritten ? p.type.name.replace(/^system\./i, '') : ck.resolveRef(p.type, cls)));
    const inherited = declared.find((s) => s.params.length === params.length && s.params.every((name, i) => sameWritten(params[i]!, name)));
    if (!inherited) continue;
    if (parent && ck.table.lineage(parent).some((s) => (s.methods.get(key) ?? []).some((sm) => sameParams(ck, m, cls, sm, s)))) continue;
    const toString = key === 'tostring';
    const notOverriding = () => ck.report(`@Override specified for non-overriding method: ${signature(m, cls.name)}`, m.loc);
    if (key === 'gettypename') ck.report(`Method already defined: ${m.name} ${inherited.returns} ${cls.name}.${m.name}() from the type ${cls.name}`, { ...m.loc, line: null as unknown as number });
    else if (!overrides) {
      if (!toString) ck.report(`Method must use the override keyword: ${signature(m, cls.name)}`, m.loc);
    } else if (!(toString ? ['public', 'protected', 'global'] : ['public', 'global']).some((k) => m.modifiers.includes(k))) {
      if (!toString) ck.report(`Cannot reduce the visibility of method: ${signature(m, cls.name)}`, m.loc);
    } else if (miswritten) notOverriding();
    else {
      if (m.returnType && isWrittenWithRefusedSystem(m.returnType)) refuseSystemName(ck, m.returnType);
      const returns = m.returnType ? ck.resolveRef(m.returnType, cls) : VOID;
      if (sameWritten(returns, inherited.returns) || (m.returnType && isWrittenWithRefusedSystem(m.returnType))) continue;
      if (toString) notOverriding();
      else ck.report(`Method return types clash: ${formatStatic(returns)} vs ${inherited.returns} from the type ${cls.name}`, m.loc);
    }
  }
}

const sameWritten = (type: StaticType | string, name: string): boolean =>
  typeof type === 'string' ? type.toLowerCase() === name.toLowerCase() : type.kind === 'void' ? name === 'void' : type.kind === 'named' && !type.user && type.name.replace(/^system\./i, '').toLowerCase() === name.toLowerCase();

type Required = { name: string; params: A.TypeRef[]; returns: StaticType; signature: string; from: UserClass; platform?: true };

function required(ck: Checker, cls: UserClass): Required[] {
  const own = ck.table.interfaces(cls).flatMap((iface) =>
    iface.decl.methods.map((m) => ({ name: m.name, params: m.params.map((p) => p.type), returns: m.returnType ? ck.resolveRef(m.returnType, iface) : VOID, signature: qualifiedSignature(ck, m, iface), from: iface })),
  );
  const platform = ck.table.lineage(cls).flatMap((c) =>
    c.decl.implements.flatMap((ref) => {
      const found = !ck.table.lookup(ref.name, c.outer ?? c) && platformInterface(ref);
      return found && !(takesTypeArgument(found) && !ref.args.length) ? platformMethods(found, ref).map((m) => ({ ...m, returns: m.returns.name === 'void' ? VOID : ck.resolveRef(m.returns, c), from: c, platform: true as const })) : [];
    }),
  );
  return [...own, ...platform];
}

function returnsWhatIsAsked(ck: Checker, m: A.MethodDecl, owner: UserClass, wanted: Required): boolean {
  const returns = m.returnType ? ck.resolveRef(m.returnType, owner) : VOID;
  if (hasUnknown(returns) || hasUnknown(wanted.returns) || sameStatic(returns, wanted.returns)) return true;
  return covers(ck, wanted.returns, returns);
}

function everyObjectHas(wanted: Required, lineage: UserClass[]): boolean {
  const name = wanted.name.toLowerCase();
  const type = name === 'tostring' && !wanted.params.length ? 'String' : name === 'hashcode' && !wanted.params.length ? 'Integer' : name === 'equals' && wanted.params.length === 1 ? 'Boolean' : undefined;
  if (!type) return false;
  if (isNamed(wanted.returns, type)) return true;
  return type === 'String' && !lineage.some((c) => c.methods.has(name));
}

function checkInterfaceToString(ck: Checker, cls: UserClass) {
  for (const m of cls.decl.methods) {
    if (m.name.toLowerCase() !== 'tostring' || m.params.length) continue;
    const returns = m.returnType ? ck.resolveRef(m.returnType, cls) : VOID;
    if (!hasUnknown(returns) && !isNamed(returns, 'String')) ck.report(`Method return types clash: ${formatStatic(returns)} vs String from the type ${cls.name}`, { ...m.loc, line: m.nameLine });
  }
}

function checkInheritedReturns(ck: Checker, cls: UserClass) {
  const returned = (m: A.MethodDecl, of: UserClass) => (m.returnType ? ck.resolveRef(m.returnType, of) : VOID);
  for (const parent of ck.table.interfaces(cls)) {
    for (const m of cls.decl.methods) {
      const inherited = (parent.methods.get(m.name.toLowerCase()) ?? []).find((p) => sameParams(ck, m, cls, p, parent));
      if (!inherited) continue;
      const [asked, own] = [returned(inherited, parent), returned(m, cls)];
      if (!hasUnknown(asked) && !hasUnknown(own) && !sameStatic(asked, own)) ck.report(`Method return types clash: ${formatStatic(asked)} vs ${formatStatic(own)} from the type ${parent.name}`, cls.decl.loc);
    }
  }
}

function checkInterfaces(ck: Checker, cls: UserClass) {
  if (cls.decl.typeKind !== 'class' || cls.decl.modifiers.includes('abstract') || ck.table.foreignBase(cls)) return;
  const lineage = ck.table.lineage(cls);
  for (const wanted of required(ck, cls)) {
    const found = lineage.flatMap((c) =>
      (c.methods.get(wanted.name.toLowerCase()) ?? [])
        .filter((m) => (!m.modifiers.includes('override') || overridesSomething(ck, m, c)) && implementsParams(ck, m, c, wanted) && returnsWhatIsAsked(ck, m, c, wanted))
        .map((m) => m),
    )[0];
    if (!found && everyObjectHas(wanted, lineage)) continue;
    if (!found) ck.report(`Class ${cls.name} must implement the method: ${wanted.signature}`, cls.decl.loc);
    else if (visibilityOf(found) < 2) ck.report(`${cls.name}: Overriding implementations of global or public interface methods must be global or public: ${wanted.signature}`, cls.decl.loc);
  }
}

function implementsParams(ck: Checker, impl: A.MethodDecl, implOwner: UserClass, wanted: Required): boolean {
  if (impl.params.length !== wanted.params.length) return false;
  return impl.params.every((p, i) => {
    const q = wanted.params[i]!;
    const have = ck.resolveRef(p.type, implOwner);
    const want = ck.resolveRef(q, wanted.from);
    const bare = (t: A.TypeRef) => typeRefText(t).toLowerCase().replace(/^system\./, '');
    if (hasUnknown(have) || hasUnknown(want)) return !ck.orgTypes || bare(p.type) === bare(q);
    return accepts(ck, have, want, false) || (isNamed(want, 'String') && isNamed(have, 'Id'));
  });
}

function accepts(ck: Checker, have: StaticType, want: StaticType, narrowerOk: boolean): boolean {
  if (sameStatic(have, want) || isNamed(have, 'Object')) return true;
  if (have.kind !== 'named' || want.kind !== 'named' || have.user || want.user) return false;
  const objectType = (t: StaticType) => t.kind === 'named' && !t.user && mayBeObject(ck, t.name);
  if (isNamed(have, 'SObject') && objectType(want)) return true;
  if (narrowerOk && isNamed(want, 'SObject') && objectType(have)) return true;
  const isList = have.name.toLowerCase() === 'list';
  if (have.name === 'Iterable' && want.name.toLowerCase() === 'list') return accepts(ck, have.args[0]!, want.args[0]!, false);
  return have.name === want.name && have.args.length === want.args.length && have.args.every((a, i) => accepts(ck, a, want.args[i]!, isList));
}

function qualifiedSignature(ck: Checker, m: A.MethodDecl, iface: UserClass): string {
  const ref = (t: A.TypeRef): string => {
    const native = ck.natives.findClass(t.name);
    const resolved = ck.resolveRef(t, iface);
    const inSystem = resolved.kind === 'named' && !resolved.user && /^(\w+Exception|Iterable|Iterator|Comparator|Type)$/.test(resolved.name);
    const shown = native?.namespace === 'Schema' ? `Schema.${native.name}` : inSystem ? `System.${resolved.name}` : resolved.kind === 'named' && resolved.user ? resolved.name : t.name;
    return t.args.length ? `${shown}<${t.args.map(ref).join(',')}>` : shown;
  };
  return `${m.returnType ? ref(m.returnType) : 'void'} ${iface.name}.${m.name}(${m.params.map((p) => ref(p.type)).join(', ')})`;
}

function checkSuperConstructor(ck: Checker, cls: UserClass) {
  const parent = ck.table.superOf(cls);
  const ctors = parent?.decl.constructors ?? [];
  if (!parent || inheritsExceptionConstructors(ck, cls) || !ctors.length || ctors.some((c) => !c.params.length)) return;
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
