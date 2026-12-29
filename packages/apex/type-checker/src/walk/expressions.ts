// Checker: expressions — names, members, operators, instanceof, `new`.

import * as A from '@napex/apex-parser';
import { findField, isEventId, isReadOnlyYetSettable, isWriteable, sharingReason, type SObjectDescribe } from '@napex/apex-model';
import { isStatic, type UserClass } from '../classes/classes.ts';
import { UNKNOWN, formatStatic, isNamed, isPrimitive, named, objectSide, sobjectType, numericRank, type StaticType, bareName } from '../types/static-type.ts';
import { type Ctx, type Target, type NativeTypeInfo, Checker } from '../checker.ts';
import { qualifiedName } from '../classes/qualified-name.ts';
import { assignment } from './statements.ts';
import { firstValueName, refusedFirstValue } from './first-values.ts';
import { arithmeticExpr, logicalExpr, walked } from './operands.ts';
import { field, fieldType, sobjectDescribe } from '../database/soql.ts';
import { noteMissingField } from '../references/missing-fields.ts';
import { noteNativeMember, noteNativeNew } from '../references/missing-members.ts';
import { castNeverHolds, classType, enumName, fullNativeName, instanceOfVerdict, mismatchedEnums, parseSig, platformEnum } from '../types/typing.ts';
import { labelType } from '../references/labels.ts';
import { argumentFits } from '../references/native-arguments.ts';
import { shownClass } from '../references/wrong-receiver.ts';
import { chooseConstructor } from '../types/user-overloads.ts';
import { inheritsExceptionConstructors } from '../classes/declarations.ts';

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
      if (member && (isStatic(member) || (ctx.instance && c === ctx.owner))) return ck.resolveRef(member.type, s);
    }
    if (ck.table.foreignBase(c)) return UNKNOWN;
  }
  if (!ctx.scriptBody && !ctx.owner?.outer && ck.topLevelNames.has(key)) return UNKNOWN;
  return undefined;
}

function namesFieldOfOwners(ck: Checker, name: string, ctx: Ctx): boolean {
  const key = name.toLowerCase();
  for (let c = ctx.owner; c; c = c.outer) if (ck.table.lineage(c).some((s) => s.fields.has(key) || s.properties.has(key))) return true;
  return false;
}

export function checkUnreachableField(ck: Checker, e: A.Expr, left: Target, ctx: Ctx): void {
  if (!('foreign' in left) || e.kind !== 'Name' || !ck.orgTypes || !namesFieldOfOwners(ck, e.name, ctx)) return;
  const mayBeNamespace = NAMESPACE.test(e.name) || /^label$/i.test(e.name) || ck.orgTypes.mayBeType(`${e.name}.Type.Inner`);
  if (!mayBeNamespace && !ck.orgTypes.mayBeType(e.name)) missingName(ck, e.name, e.loc, ctx);
}

function forwardReference(name: string, ctx: Ctx): A.FieldDecl | undefined {
  const field = ctx.initializing && ctx.owner?.fields.get(name.toLowerCase());
  if (!field || ctx.scope.lookup(name)) return undefined;
  const [from, to] = [ctx.initializing!, field.loc];
  return to.line > from.line || (to.line === from.line && to.col >= from.col) ? field : undefined;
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
    const forward = t && forwardReference(e.name, ctx);
    if (forward) {
      ck.report(`Illegal forward reference: ${forward.name}`, e.loc);
      return note(ck, e, { type: UNKNOWN });
    }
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
    const twice = constantReadTwice(ck, e.target, ctx);
    if (twice) {
      ck.report(`Variable does not exist: ${twice}`, e.loc);
      return note(ck, e, { type: UNKNOWN });
    }
    const token = fieldToken(ck, e.target, ctx);
    if (token) return note(ck, e, { type: tokenMember(ck, token, e.name, e.loc) });
    const left = targetOf(ck, e.target, ctx);
    checkSplitAfterType(ck, e, left, ctx);
    checkUnreachableField(ck, e.target, left, ctx);
    if (e.target.kind === 'Dot' && compoundPath(ck, ck.types.get(e.target.target), e.target.name, e.loc)) return note(ck, e, { type: UNKNOWN });
    noteNativeMember(ck, e, left);
    if ('cls' in left) return note(ck, e, { type: staticMember(ck, left.cls, e.name, e.loc) });
    if ('native' in left && left.native.name === 'SObjectType' && e.target.kind === 'Name' && ck.orgTypes?.mayBeType(e.name) === false) {
      ck.report(`Variable does not exist: ${qualified}`, e.loc);
    }
    const constant = 'native' in left ? left.native.properties?.get(e.name.toLowerCase()) : undefined;
    if (constant?.final) {
      if (ck.stored.has(e)) reportFinal(ck, e);
      return note(ck, e, { type: parseSig(ck, constant.type, () => undefined) });
    }
    const described = 'type' in left ? undefined : describeToken(ck, e, ctx);
    if (described) return note(ck, e, { type: described });
    if ('native' in left && constantName(left.native, e.name)) {
      if (ck.stored.has(e)) reportFinal(ck, e);
      return note(ck, e, { type: named(enumName(left.native)) });
    }
    if (!('type' in left)) return { foreign: true };
    if (!ck.stored.has(e)) readable(ck, left.type, e.name, e.loc);
    return note(ck, e, { type: member(ck, left.type, e, ctx) });
  }
  return { type: ck.expr(e, ctx) };
}

function describeToken(ck: Checker, e: A.DotExpr, ctx: Ctx): StaticType | undefined {
  if (fieldToken(ck, e, ctx)) return named('Schema.SObjectField');
  return e.name.toLowerCase() === 'sobjecttype' && objectNamed(ck, e.target, ctx) ? named('Schema.SObjectType') : undefined;
}

function objectNamed(ck: Checker, e: A.Expr, ctx: Ctx): SObjectDescribe | undefined {
  if (leftmostIsValue(ck, e, ctx)) return undefined;
  const written = qualifiedName(e)?.replace(/^schema\./i, '');
  if (!written || written.includes('.') || ck.table.lookup(written, ctx.owner)) return undefined;
  return sobjectDescribe(ck, written);
}

function constantReadTwice(ck: Checker, e: A.Expr, ctx: Ctx): string | undefined {
  if (e.kind !== 'Dot' || e.target.kind !== 'Dot' || leftmostIsValue(ck, e, ctx)) return undefined;
  const base = targetOf(ck, e.target.target, ctx);
  if (!('native' in base) || !constantName(base.native, e.target.name)) return undefined;
  return constantName(base.native, e.name);
}

function fieldToken(ck: Checker, e: A.Expr, ctx: Ctx): { object: SObjectDescribe; field: string } | undefined {
  if (e.kind !== 'Dot' || leftmostIsValue(ck, e, ctx)) return undefined;
  const object = objectNamed(ck, e.target, ctx);
  return object && findField(object, e.name) ? { object, field: e.name } : undefined;
}

function tokenMember(ck: Checker, token: { object: SObjectDescribe; field: string }, name: string, loc: A.Loc): StaticType {
  if (token.field.toLowerCase() === 'rowcause' && sharingReason(token.object, name)) return named('String');
  ck.report(`Variable does not exist: ${name}`, loc);
  return UNKNOWN;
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

function member(ck: Checker, t: StaticType, e: A.DotExpr, ctx: Ctx): StaticType {
  const { name, loc } = e;
  if (t.kind === 'named' && !t.user && bareName(t).toLowerCase() === 'sobject' && name.toLowerCase() === 'id') return named('Id');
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
  const constant = t.kind === 'named' ? enumConstant(ck, t, name) : undefined;
  if (constant) {
    if (ck.stored.has(e) && platformEnum(ck, t) && !leftmostIsValue(ck, e, ctx)) reportFinal(ck, e);
    else ck.report(`Static field cannot be referenced from a non static context: ${constant.name} from the type ${constant.type}`, loc);
    return UNKNOWN;
  }
  if (platformEnum(ck, t)) {
    ck.report(`Variable does not exist: ${name}`, loc);
    return UNKNOWN;
  }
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

function enumConstant(ck: Checker, t: StaticType & { kind: 'named' }, written: string): { name: string; type: string } | undefined {
  const native = t.user ? undefined : ck.natives.findClass(t.name);
  const name = t.user ? t.user.decl.enumConstants.find((c) => c.name.toLowerCase() === written.toLowerCase())?.name : native && constantName(native, written);
  return name === undefined ? undefined : { name, type: t.user?.name ?? enumName(native!) };
}

function constantName(native: NativeTypeInfo, written: string): string | undefined {
  const key = written.toLowerCase();
  return native.enumConstants?.map((c) => (c.native as { name: string }).name).find((n) => n.toLowerCase() === key);
}

function reportFinal(ck: Checker, e: A.DotExpr): void {
  ck.report(`Final members can only be assigned in their declaration, init blocks, or constructors: ${e.name}`, e.loc);
}

function nativeProperty(ck: Checker, type: string, name: string, loc: A.Loc): StaticType {
  if (/^(schema\.)?sobjectfield$/i.test(type)) ck.report(`Variable does not exist: ${name}`, loc);
  const lineage = ck.natives.lineage(ck.natives.findClass(type));
  if (lineage.some((c) => c.fields?.has(name.toLowerCase()))) return UNKNOWN;
  const listing = lineage.flatMap((c) => c.getters ?? []);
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

function nativeConstruction(ck: Checker, e: A.NewExpr, native: NativeTypeInfo, args: StaticType[]) {
  if (native.enumConstants) return ck.report(`Type cannot be constructed: ${shownClass(native)}`, e.loc);
  if (native.notConstructible) return ck.report(`Type cannot be constructed: ${native.name}`, e.loc);
  if (native.abstractClass) return ck.report(`Abstract classes cannot be constructed: ${native.name}`, e.loc);
  const own = native.constructors ?? [];
  const exception = ck.natives.lineage(native).some((c) => c.name === 'Exception');
  const hidden = native.hiddenConstructors ?? [];
  const oneParameter = [...own.map((c) => c.params), ...hidden].filter((params) => params.length === 1);
  if (args.length === 1 && args[0]!.kind === 'null' && oneParameter.length > 1 && !native.takesNullLiteral && exception) {
    return ck.report(`Ambiguous method signature: void <init>(${formatStatic(args[0]!)})`, e.loc);
  }
  if (!native.exactConstructors) return;
  const takes = (params: readonly string[]) => params.length === args.length && params.every((p, i) => argumentFits(ck, args[i]!, parseSig(ck, p, () => undefined)));
  const name = exception ? enumName(native) : fullNativeName(native);
  const unseen = hidden.filter(takes);
  if (unseen.length > 1 && exception && !native.takesNullLiteral && args.some((a) => a.kind === 'null')) return ck.report(`Ambiguous method signature: void <init>(${args.map(formatStatic).join(', ')})`, e.loc);
  const [invisible] = unseen;
  if (invisible) return ck.report(`Method is not visible: void ${name}.<init>(${invisible.join(', ')})`, e.loc);
  const fields = e.args.some((a) => a.kind === 'Assign');
  if (!(exception && fields) && own.some((c) => takes(c.params))) return;
  ck.report(fields ? `Invalid constructor syntax, name=value pairs can only be used for SObjects: ${name}` : `Constructor not defined: [${name}].<Constructor>(${args.map(formatStatic).join(', ')})`, e.loc);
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
  const before = ck.problems.length;
  if (init?.kind === 'Elements') firstElements(ck, init.values, t, e.loc, ctx);
  if (init?.kind === 'Pairs') firstPairs(ck, init.pairs, t, ctx);
  if (init?.kind === 'Size') ck.expr(init.size, ctx);
  if ((init?.kind === 'Elements' || init?.kind === 'Pairs') && ck.problems.length > before) return UNKNOWN;
  const native = t.kind === 'named' && !t.user && !t.sobject ? ck.natives.findClass(t.name) : undefined;
  if (native && !e.type.args.length && !init) nativeConstruction(ck, e, native, args);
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
  const taken = chooseConstructor(ck, cls, args, e);
  const exception = inheritsExceptionConstructors(ck, cls);
  const fits = exception || ctors.length ? taken : !args.length || !!ck.table.foreignBase(cls);
  if (!fits && !(!exception && ctors.length && ck.table.foreignBase(cls))) {
    ck.report(`Constructor not defined: [${cls.name}].<Constructor>(${args.map(formatStatic).join(', ')})`, e.loc);
  }
  return t;
}

function firstElements(ck: Checker, values: A.Expr[], t: StaticType, loc: A.Loc, ctx: Ctx) {
  const element = t.kind === 'named' && !t.user && t.args.length === 1 ? t.args[0]! : UNKNOWN;
  const before = ck.problems.length;
  for (const value of values) {
    const type = ck.expr(value, ctx);
    const from = ck.problems.length === before && refusedFirstValue(ck, value, type, element);
    if (from) ck.report(`Initial expression is of incorrect type, expected: ${firstValueName(ck, element)} but was: ${firstValueName(ck, from)}`, loc);
  }
}

function firstPairs(ck: Checker, pairs: { key: A.Expr; value: A.Expr }[], t: StaticType, ctx: Ctx) {
  const [keys = UNKNOWN, values = UNKNOWN] = t.kind === 'named' && !t.user && t.args.length === 2 ? t.args : [];
  const before = ck.problems.length;
  const refuse = (side: 'key' | 'value', expr: A.Expr, type: StaticType, to: StaticType) => {
    const from = ck.problems.length === before && refusedFirstValue(ck, expr, type, to);
    if (from) ck.report(`Invalid ${side} type ${firstValueName(ck, from)} for ${firstValueName(ck, to)}`, expr.loc);
  };
  for (const { key, value } of pairs) {
    const [keyType, valueType] = [ck.expr(key, ctx), ck.expr(value, ctx)];
    refuse('key', key, keyType, keys);
    refuse('value', value, valueType, values);
  }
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

function nativeOf(ck: Checker, owner: StaticType | undefined) {
  return owner?.kind === 'named' && !owner.sobject && !owner.user ? ck.natives.findClass(owner.name) : undefined;
}

function reportNotVisible(ck: Checker, native: { namespace?: string; name: string }, member: string, loc: A.Loc) {
  ck.report(`Variable is not visible: ${fullNativeName(native)}.${member}`, loc);
}

function readable(ck: Checker, owner: StaticType, name: string, loc: A.Loc) {
  const native = nativeOf(ck, owner);
  if (native?.unreadableFields?.has(name.toLowerCase())) reportNotVisible(ck, native, name, loc);
}

export function writeable(ck: Checker, owner: StaticType | undefined, name: string, loc: A.Loc, ctx: Ctx): boolean {
  const native = nativeOf(ck, owner);
  if (native && (native.readOnlyFields?.has(name.toLowerCase()) || ck.natives.lineage(native).some((c) => c.getters?.has(name.toLowerCase())))) {
    reportNotVisible(ck, native, name, loc);
    return false;
  }
  if (owner?.kind !== 'named' || !owner.sobject || owner.sobject.partial) return true;
  if (/__mdt$/i.test(owner.sobject.name)) return true;
  const f = field(ck, owner.sobject, name);
  if (!f || isWriteable(f)) return true;
  if ((f.type === 'complexvalue' || isReadOnlyYetSettable(f, owner.sobject)) && !ctx.scriptBody) return true;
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
  const [[l, r], sound] = walked(ck, () => [ck.expr(e.left, ctx), ck.expr(e.right, ctx)] as const);
  if (A.isBitwiseOp(e.op)) return bitwiseType(e.op, l, r);
  switch (e.op) {
    case '&&':
    case '||':
      return logicalExpr(ck, e.loc, sound, l, r);
    case '==':
    case '!=':
    case '<':
    case '<=':
    case '>':
    case '>=': {
      const text = (t: StaticType) => isNamed(t, 'Decimal') || isNamed(t, 'String');
      const token = (t: StaticType) => (t.kind === 'named' && !t.user ? /^(?:schema\.)?(sobject(?:field|type))$/i.exec(t.name)?.[1]!.toLowerCase() : undefined);
      const tokens = !!token(l) && !!token(r) && token(l) !== token(r);
      if ((e.op === '==' || e.op === '!=') && (tokens || (text(l) && isNamed(r, 'Boolean')) || (isNamed(l, 'Boolean') && text(r)) || mismatchedEnums(ck, l, r))) ck.report(`Comparison arguments must be compatible types: ${formatStatic(l)}, ${formatStatic(r)}`, e.loc);
      const relational = e.op === '<' || e.op === '<=' || e.op === '>' || e.op === '>=';
      const cls = relational && l.kind === 'named' && !l.user ? ck.natives.findClass(l.name) : undefined;
      if (cls?.noInequality || cls?.enumConstants) ck.report(`Inequality operator not allowed for this type: ${cls.enumConstants ? enumName(cls) : fullNativeName(cls)}`, e.loc);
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
      return objectSide(l, r) ?? (l.kind === 'named' ? l : l.kind === 'null' ? r : UNKNOWN);
    case '+':
    case '-':
    case '*':
    case '/':
      return arithmeticExpr(ck, e.loc, sound, e.op, l, r);
  }
}

export function castExpr(ck: Checker, e: A.CastExpr, ctx: Ctx): StaticType {
  const from = ck.expr(e.value, ctx);
  const to = ck.resolveRef(e.type, ctx.owner);
  if (castNeverHolds(ck, from, to)) ck.report(`Incompatible types since an instance of ${formatStatic(from)} is never an instance of ${formatStatic(to)}`, e.loc);
  return to;
}

export function instanceOf(ck: Checker, e: A.InstanceOfExpr, ctx: Ctx) {
  const v = ck.expr(e.value, ctx);
  const t = ck.resolveRef(e.type, ctx.owner);
  const verdict = instanceOfVerdict(ck, v, t);
  if (verdict) {
    const how = verdict === 'always' ? 'is always true since an instance of %s is always' : 'is always false since an instance of %s is never';
    ck.report(`Operation instanceof ${how.replace('%s', formatStatic(v))} an instance of ${formatStatic(t)}`, e.loc);
    return;
  }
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
