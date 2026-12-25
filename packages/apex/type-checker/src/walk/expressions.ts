// Checker: expressions — names, members, operators, instanceof, `new`.

import * as A from '@napex/apex-parser';
import { isEventId, isWriteable, type SObjectDescribe } from '@napex/apex-model';
import type { UserClass } from '../classes/classes.ts';
import { UNKNOWN, formatStatic, isNamed, isPrimitive, named, sobjectType, numericRank, type StaticType } from '../types/static-type.ts';
import { type Ctx, type Target, Checker } from '../checker.ts';
import { qualifiedName } from '../classes/qualified-name.ts';
import { assignment } from './statements.ts';
import { field, fieldType } from '../database/soql.ts';
import { noteMissingField } from '../references/missing-fields.ts';
import { noteNativeMember, noteNativeNew } from '../references/missing-members.ts';
import { classType, parseSig } from '../types/typing.ts';
import { labelType } from '../references/labels.ts';
import { chooseConstructor } from '../types/user-overloads.ts';

export function missingName(ck: Checker, name: string, loc: A.Loc, ctx: Ctx) {
  const forward = ctx.scriptBody && ck.topLevelNames.has(name.toLowerCase());
  ck.report(`${forward ? 'Illegal forward reference' : 'Variable does not exist'}: ${name}`, loc);
}

function nameType(ck: Checker, name: string, ctx: Ctx): StaticType | undefined {
  const local = ctx.scope.lookup(name);
  if (local) return local;
  const key = name.toLowerCase();
  for (let c = ctx.owner; c; c = c.outer) {
    for (const s of ck.table.lineage(c)) {
      if (!ctx.instance && s !== c && ck.natives.findClass(name)) continue;
      const member = s.fields.get(key) ?? s.properties.get(key);
      if (member) return ck.resolveRef(member.type, s);
    }
    if (ck.table.foreignBase(c)) return UNKNOWN;
  }
  if (!ctx.scriptBody && !ctx.owner?.outer && ck.topLevelNames.has(key)) return UNKNOWN;
  return undefined;
}

const splitInside = (e: A.Expr): boolean => e.kind === 'Dot' && (!!e.split || splitInside(e.target));

const NAMESPACE = /^(system|schema|database)$/i;

function namesType(ck: Checker, name: string, ctx: Ctx): boolean {
  return NAMESPACE.test(name) || /^schema\.\w+$/i.test(name) || !!ck.table.lookup(name, ctx.owner) || !!ck.natives.findClass(name) || !!ck.orgTypes?.sobject(name);
}

function reportSplit(ck: Checker, e: A.Expr, loc: A.Loc): void {
  if (e.kind === 'Name') ck.report(`Variable does not exist: ${e.name}`, loc);
  else if (e.kind === 'Dot') reportSplit(ck, e.target, loc);
}

export function checkSplitAfterType(ck: Checker, e: A.DotExpr | A.CallExpr, left: Target, ctx: Ctx): void {
  if (!e.split || !e.target || 'type' in left) return;
  const name = e.target.kind === 'Name' ? e.target.name : e.target.kind === 'Dot' && !leftmostIsValue(ck, e.target, ctx) ? qualifiedName(e.target) : undefined;
  if (name && namesType(ck, name, ctx)) reportSplit(ck, e.target, e.loc);
}

export function targetOf(ck: Checker, e: A.Expr, ctx: Ctx): Target {
  if (e.kind === 'Name') {
    const t = nameType(ck, e.name, ctx);
    if (t) return note(ck, e, { type: t });
    const cls = ck.table.lookup(e.name, ctx.owner);
    if (cls) return { cls };
    const native = ck.natives.findClass(e.name);
    if (native) return { native };
    return { foreign: true };
  }
  if (e.kind === 'Dot') {
    const label = labelType(ck, e, ctx);
    if (label) return note(ck, e, { type: label });
    const qualified = qualifiedName(e);
    if (qualified && !leftmostIsValue(ck, e, ctx)) {
      const cls = ck.table.lookup(qualified, ctx.owner);
      const outerName = qualifiedName(e.target);
      const outer = outerName ? ck.table.lookup(outerName, ctx.owner) : undefined;
      const member = outer && (outer.fields.get(e.name.toLowerCase()) ?? outer.properties.get(e.name.toLowerCase()));
      const hidden = !!member && member.modifiers.includes('static');
      const native = ck.natives.findClass(qualified);
      if ((cls && !hidden) || native) {
        if (splitInside(e.target)) reportSplit(ck, e.target, e.loc);
        return cls && !hidden ? { cls } : { native: native! };
      }
    }
    const left = targetOf(ck, e.target, ctx);
    checkSplitAfterType(ck, e, left, ctx);
    if (e.target.kind === 'Dot' && compoundPath(ck, ck.types.get(e.target.target), e.target.name, e.loc)) return note(ck, e, { type: UNKNOWN });
    noteNativeMember(ck, e, left);
    if ('cls' in left) return note(ck, e, { type: staticMember(ck, left.cls, e.name, e.loc) });
    if ('native' in left && left.native.name === 'SObjectType' && e.target.kind === 'Name' && ck.orgTypes?.mayBeType(e.name) === false) {
      ck.report(`Variable does not exist: ${qualified}`, e.loc);
    }
    if (!('type' in left)) return { foreign: true };
    return note(ck, e, { type: member(ck, left.type, e.name, e.loc) });
  }
  return { type: ck.expr(e, ctx) };
}

function note<T extends { type: StaticType }>(ck: Checker, e: A.Expr, t: T): T {
  ck.types.set(e, t.type);
  return t;
}

export function leftmostIsValue(ck: Checker, e: A.Expr, ctx: Ctx): boolean {
  while (e.kind === 'Dot') e = e.target;
  return e.kind !== 'Name' || nameType(ck, e.name, ctx) !== undefined;
}

function staticMember(ck: Checker, cls: UserClass, name: string, loc: A.Loc): StaticType {
  const key = name.toLowerCase();
  if (cls.decl.enumConstants.some((c) => c.name.toLowerCase() === key)) return classType(ck, cls);
  const member = cls.fields.get(key) ?? cls.properties.get(key);
  if (member) return ck.resolveRef(member.type, cls);
  if (!cls.inner.has(key)) ck.report(`Variable does not exist: ${name}`, loc);
  return UNKNOWN;
}

function member(ck: Checker, t: StaticType, name: string, loc: A.Loc): StaticType {
  if (t.kind === 'named' && t.sobject) {
    const field = fieldType(ck, t.sobject, name);
    if (field) return field;
    if (isEventId(t.sobject, name)) return UNKNOWN;
    if (!t.sobject.partial && !t.sobject.partialChildren) {
      ck.report(`Variable does not exist: ${name}`, loc);
      noteMissingField(ck, t.sobject.name, name, loc);
    }
    return UNKNOWN;
  }
  const cls = t.kind === 'named' ? t.user : undefined;
  if (t.kind === 'named' && !cls) return nativeProperty(ck, t.name, name, loc);
  if (!cls || cls.decl.typeKind !== 'class') return UNKNOWN;
  const key = name.toLowerCase();
  for (const s of ck.table.lineage(cls)) {
    const member = s.fields.get(key) ?? s.properties.get(key);
    if (member) return ck.resolveRef(member.type, s);
  }
  if (!ck.table.foreignBase(cls)) ck.report(`Variable does not exist: ${name}`, loc);
  return UNKNOWN;
}

function nativeProperty(ck: Checker, type: string, name: string, loc: A.Loc): StaticType {
  const listing = ck.natives.lineage(ck.natives.findClass(type)).flatMap((c) => c.getters ?? []);
  const found = listing.find((g) => g.has(name.toLowerCase()))?.get(name.toLowerCase());
  if (found) return parseSig(ck, found.type, () => undefined);
  if (listing.length) ck.report(`Variable does not exist: ${name}`, loc);
  return UNKNOWN;
}

function compoundPath(ck: Checker, owner: StaticType | undefined, name: string, loc: A.Loc): boolean {
  const record = owner?.kind === 'named' ? owner.sobject : undefined;
  const f = record && field(ck, record, name);
  if (f?.type !== 'address' && f?.type !== 'location') return false;
  ck.report(`A non foreign key field cannot be referenced in a path expression: ${f.name}`, loc);
  return true;
}

export function newExpr(ck: Checker, e: A.NewExpr, ctx: Ctx): StaticType {
  const t = ck.resolveRef(e.type, ctx.owner);
  const userType = t.kind === 'named' && !!t.user;
  const args = e.args.map((a) => {
    if (userType || a.kind !== 'Assign' || a.target.kind !== 'Name') return ck.expr(a, ctx);
    const value = ck.expr(a.value, ctx);
    if (t.kind === 'named' && t.sobject) sobjectArg(ck, t.sobject, a.target.name, value, a, ctx);
    return value;
  });
  copyOfTypedList(ck, t, args, e.loc);
  noteNativeNew(ck, e, t);
  const init = e.init;
  if (init?.kind === 'Elements') init.values.forEach((x) => ck.expr(x, ctx));
  if (init?.kind === 'Pairs') init.pairs.forEach((p) => (ck.expr(p.key, ctx), ck.expr(p.value, ctx)));
  if (init?.kind === 'Size') ck.expr(init.size, ctx);
  const native = t.kind === 'named' && !t.user && !t.sobject ? ck.natives.findClass(t.name) : undefined;
  if (native?.exactConstructors && native.constructors && !e.type.args.length && !init) {
    const fitsNative = native.constructors.some(
      (c) => c.params.length === args.length && c.params.every((p, i) => ck.assignable(args[i]!, parseSig(ck, p, () => undefined)) !== 'no'),
    );
    if (!fitsNative) {
      const name = `${native.namespace ? `${native.namespace}.` : ''}${native.name}`;
      const fields = e.args.some((a) => a.kind === 'Assign');
      ck.report(fields ? `Invalid constructor syntax, name=value pairs can only be used for SObjects: ${name}` : `Constructor not defined: [${name}].<Constructor>(${args.map(formatStatic).join(', ')})`, e.loc);
    }
  }
  const cls = t.kind === 'named' ? t.user : undefined;
  if (!cls || e.type.args.length || init || cls.decl.typeKind !== 'class') return t;
  if (cls.decl.modifiers.includes('abstract')) {
    ck.report(`Abstract classes cannot be constructed: ${cls.name}`, e.loc);
    return t;
  }
  const ctors = cls.decl.constructors;
  if (ctors.length && cls.stub && !inFake(ctx.owner)) {
    const listed = ck.natives.findClass(cls.stub.name)?.constructors ?? [];
    const reachable = listed.some(
      (c) => c.params.length === args.length && c.params.every((p, i) => ck.assignable(args[i]!, parseSig(ck, p, () => undefined)) !== 'no'),
    );
    if (!reachable) ck.report(`Constructor not defined: [${cls.name}].<Constructor>(${args.map(formatStatic).join(', ')})`, e.loc);
    return t;
  }
  chooseConstructor(ck, cls, args, e);
  const fits = ctors.length
    ? ctors.some((c) => c.params.length === args.length && c.params.every((p, i) => ck.assignable(args[i]!, ck.resolveRef(p.type, cls)) !== 'no'))
    : !args.length || !!ck.table.foreignBase(cls);
  if (!fits && !(ctors.length && ck.table.foreignBase(cls))) {
    ck.report(`Constructor not defined: [${cls.name}].<Constructor>(${args.map(formatStatic).join(', ')})`, e.loc);
  }
  return t;
}

function copyOfTypedList(ck: Checker, t: StaticType, args: StaticType[], loc: A.Loc) {
  if (t.kind !== 'named' || t.name !== 'List' || args.length !== 1) return;
  const elem = t.args[0];
  const arg = args[0]!;
  if (elem?.kind !== 'named' || elem.name !== 'SObject' || elem.sobject) return;
  if (arg.kind !== 'named' || arg.name !== 'List' || arg.args[0]?.kind !== 'named' || !arg.args[0].sobject) return;
  ck.report(`Invalid initializer type ${formatStatic(arg)} found for ${formatStatic(t)}: expected an Integer or a List of type SObject`, loc);
}

function sobjectArg(ck: Checker, d: SObjectDescribe, name: string, value: StaticType, arg: A.AssignExpr, ctx: Ctx) {
  const field = fieldType(ck, d, name);
  if (!field) {
    if (!d.partial) {
      ck.report(`Field does not exist: ${name} on ${d.name}`, arg.target.loc);
      noteMissingField(ck, d.name, name, arg.target.loc);
    }
    return;
  }
  if (!writeable(ck, sobjectType(d), name, arg.target.loc, ctx)) return;
  if (arg.op === '=') assignment(ck, value, field, arg.value.loc);
}

export function writeable(ck: Checker, owner: StaticType | undefined, name: string, loc: A.Loc, ctx: Ctx): boolean {
  const native = owner?.kind === 'named' && !owner.sobject && !owner.user ? ck.natives.findClass(owner.name) : undefined;
  if (native && (native.readOnlyFields?.has(name.toLowerCase()) || ck.natives.lineage(native).some((c) => c.getters?.has(name.toLowerCase())))) {
    ck.report(`Variable is not visible: ${native.namespace ? `${native.namespace}.` : ''}${native.name}.${name}`, loc);
    return false;
  }
  if (owner?.kind !== 'named' || !owner.sobject || owner.sobject.partial) return true;
  if (/__mdt$/i.test(owner.sobject.name)) return true;
  const f = field(ck, owner.sobject, name);
  if (!f || isWriteable(f)) return true;
  if (f.type === 'complexvalue' && !ctx.scriptBody) return true;
  ck.report(`Field is not writeable: ${owner.sobject.name}.${f.name}`, loc);
  return false;
}

export function bitwiseType(op: A.BitwiseOp, l: StaticType, r: StaticType): StaticType {
  const shift = A.SHIFT_OPS.includes(op);
  if (isNamed(l, 'Boolean') && isNamed(r, 'Boolean')) return l;
  const a = numericRank(l);
  const b = numericRank(r);
  if (a < 0 || b < 0 || a > 1 || b > 1) return UNKNOWN;
  return named(['Integer', 'Long'][shift ? a : Math.max(a, b)]!);
}

export function binary(ck: Checker, e: A.BinaryExpr, ctx: Ctx): StaticType {
  const l = ck.expr(e.left, ctx);
  const r = ck.expr(e.right, ctx);
  if (A.isBitwiseOp(e.op)) return bitwiseType(e.op, l, r);
  switch (e.op) {
    case '&&':
    case '||':
    case '==':
    case '!=':
    case '<':
    case '<=':
    case '>':
    case '>=': {
      const text = (t: StaticType) => isNamed(t, 'Decimal') || isNamed(t, 'String');
      if ((e.op === '==' || e.op === '!=') && ((text(l) && isNamed(r, 'Boolean')) || (isNamed(l, 'Boolean') && text(r)))) ck.report(`Comparison arguments must be compatible types: ${formatStatic(l)}, ${formatStatic(r)}`, e.loc);
      const relational = e.op === '<' || e.op === '<=' || e.op === '>' || e.op === '>=';
      const cls = relational && l.kind === 'named' && !l.user ? ck.natives.findClass(l.name) : undefined;
      if (cls?.noInequality) ck.report(`Inequality operator not allowed for this type: ${cls.namespace ? `${cls.namespace}.` : ''}${cls.name}`, e.loc);
      return named('Boolean');
    }
    case '===':
    case '!==': {
      const loose = (t: StaticType) => t.kind === 'unknown' || isNamed(t, 'Object');
      const primitive = loose(l) || loose(r) ? undefined : isPrimitive(l) ? l : isPrimitive(r) ? r : undefined;
      if (primitive) ck.report(`Exact equality operator only allowed for reference types: ${primitive.name}`, e.loc);
      else if ((l.kind === 'null') !== (r.kind === 'null') && l.kind !== 'unknown' && r.kind !== 'unknown') {
        ck.report(`Comparison arguments must be compatible types: ${formatStatic(l)}, ${formatStatic(r)}`, e.loc);
      }
      return named('Boolean');
    }
    case '??':
      return l.kind === 'named' ? l : l.kind === 'null' ? r : UNKNOWN;
    case '+':
      if (isNamed(l, 'String') || isNamed(r, 'String')) return named('String');
    case '-':
    case '*':
    case '/': {
      const a = numericRank(l);
      const b = numericRank(r);
      if (a < 0 || b < 0) return UNKNOWN;
      const decimalDouble = Math.min(a, b) >= 2 && a !== b;
      return decimalDouble ? UNKNOWN : named(['Integer', 'Long', 'Decimal', 'Double'][Math.max(a, b)]!);
    }
  }
}

export function instanceOf(ck: Checker, e: A.InstanceOfExpr, ctx: Ctx) {
  const v = ck.expr(e.value, ctx);
  const t = ck.resolveRef(e.type, ctx.owner);
  const from = v.kind === 'named' ? v.user : undefined;
  const to = t.kind === 'named' ? t.user : undefined;
  if (!from || !to || from.decl.typeKind === 'interface') return;
  if (ck.table.isSubtype(from, to)) {
    ck.report(`Operation instanceof is always true since an instance of ${from.name} is always an instance of ${to.name}`, e.loc);
  } else if (to.decl.typeKind !== 'interface' && !ck.table.isSubtype(to, from)) {
    ck.report(`Operation instanceof is always false since an instance of ${from.name} is never an instance of ${to.name}`, e.loc);
  }
}

function inFake(owner: UserClass | undefined): boolean {
  for (let c = owner; c; c = c.outer) if (c.stub) return true;
  return false;
}
