// Checker: expressions — names, members, operators, instanceof, `new`.

import * as A from '@napex/parser';
import { isEventId, isWriteable, type SObjectDescribe } from '@napex/plugin-api';
import type { UserClass } from '../classes.ts';
import { UNKNOWN, formatStatic, isNamed, isPrimitive, named, sobjectType, numericRank, type StaticType } from '../static-type.ts';
import { type Ctx, type Target, Checker } from '../checker.ts';
import { qualifiedName } from '../qualified-name.ts';
import { assignment } from './statements.ts';
import { field, fieldType } from './soql.ts';
import { noteMissingField } from './missing-fields.ts';
import { noteNativeMember, noteNativeNew } from './missing-members.ts';
import { classType, parseSig } from './typing.ts';
import { labelType } from './labels.ts';
import { chooseConstructor } from './user-overloads.ts';

/** Reports a name that is not a variable in value position (types/001, 018, 019, 030). */
export function missingName(ck: Checker, name: string, loc: A.Loc, ctx: Ctx) {
  const forward = ctx.scriptBody && ck.topLevelNames.has(name.toLowerCase());
  ck.report(`${forward ? 'Illegal forward reference' : 'Variable does not exist'}: ${name}`, loc);
}

/** The type of a variable, field or property by unqualified name; undefined if there is none. */
export function nameType(ck: Checker, name: string, ctx: Ctx): StaticType | undefined {
  const local = ctx.scope.lookup(name);
  if (local) return local;
  const key = name.toLowerCase();
  for (let c = ctx.owner; c; c = c.outer) {
    for (const s of ck.table.lineage(c)) {
      // In static code an inherited member yields to a system class of the same name (inherit/046).
      if (!ctx.instance && s !== c && ck.natives.findClass(name)) continue;
      const member = s.fields.get(key) ?? s.properties.get(key);
      if (member) return ck.resolveRef(member.type, s);
    }
    // Members of a native or unknown superclass are not known.
    if (ck.table.foreignBase(c)) return UNKNOWN;
  }
  // Script methods and classes do not see the script's top-level variables at runtime; the checker leaves them alone.
  if (!ctx.scriptBody && !ctx.owner?.outer && ck.topLevelNames.has(key)) return UNKNOWN;
  return undefined;
}

/** What a Name or Dot denotes: a value of some type, a class, or something the checker does not know. */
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
      // A static field or property hides an inner type of the same name (tests/Tst_StaticShadowsType).
      const outerName = qualifiedName(e.target);
      const outer = outerName ? ck.table.lookup(outerName, ctx.owner) : undefined;
      const member = outer && (outer.fields.get(e.name.toLowerCase()) ?? outer.properties.get(e.name.toLowerCase()));
      const hidden = !!member && member.modifiers.includes('static');
      if (cls && !hidden) return { cls };
      const native = ck.natives.findClass(qualified);
      if (native) return { native };
    }
    const left = targetOf(ck, e.target, ctx);
    if (e.target.kind === 'Dot' && compoundPath(ck, ck.types.get(e.target.target), e.target.name, e.loc)) return note(ck, e, { type: UNKNOWN });
    noteNativeMember(ck, e, left);
    if ('cls' in left) return note(ck, e, { type: staticMember(ck, left.cls, e.name, e.loc) });
    // `SObjectType.Nope__c`: not an object of the org (case describe/010).
    if ('native' in left && left.native.name === 'SObjectType' && e.target.kind === 'Name' && ck.orgTypes?.mayBeType(e.name) === false) {
      ck.report(`Variable does not exist: ${qualified}`, e.loc);
    }
    if (!('type' in left)) return { foreign: true };
    return note(ck, e, { type: member(ck, left.type, e.name, e.loc) });
  }
  return { type: ck.expr(e, ctx) };
}

export function note<T extends { type: StaticType }>(ck: Checker, e: A.Expr, t: T): T {
  ck.types.set(e, t.type);
  return t;
}

export function leftmostIsValue(ck: Checker, e: A.Expr, ctx: Ctx): boolean {
  while (e.kind === 'Dot') e = e.target;
  return e.kind !== 'Name' || nameType(ck, e.name, ctx) !== undefined;
}

/** `Cls.name`: a static member of exactly this class (inherit/028), an enum constant, or an inner type. */
export function staticMember(ck: Checker, cls: UserClass, name: string, loc: A.Loc): StaticType {
  const key = name.toLowerCase();
  if (cls.decl.enumConstants.some((c) => c.name.toLowerCase() === key)) return classType(ck, cls);
  const member = cls.fields.get(key) ?? cls.properties.get(key);
  if (member) return ck.resolveRef(member.type, cls);
  if (!cls.inner.has(key)) ck.report(`Variable does not exist: ${name}`, loc);
  return UNKNOWN;
}

/** `value.name` on a value of type t (objects/013, types/024). */
export function member(ck: Checker, t: StaticType, name: string, loc: A.Loc): StaticType {
  if (t.kind === 'named' && t.sobject) {
    // sobjects/007, 008, 029
    const field = fieldType(ck, t.sobject, name);
    if (field) return field;
    if (isEventId(t.sobject, name)) return UNKNOWN;
    // A name the describe lacks may be a child relationship that source does not list.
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

/** `location.latitude`: a property of a native class that lists all it has (cases sobjects/183, 186). */
function nativeProperty(ck: Checker, type: string, name: string, loc: A.Loc): StaticType {
  const listing = ck.natives.lineage(ck.natives.findClass(type)).flatMap((c) => c.getters ?? []);
  const found = listing.find((g) => g.has(name.toLowerCase()))?.get(name.toLowerCase());
  if (found) return parseSig(ck, found.type, () => undefined);
  if (listing.length) ck.report(`Variable does not exist: ${name}`, loc);
  return UNKNOWN;
}

/** `account.BillingAddress.City`: a compound field's parts are read from a variable of its type (case sobjects/191). */
export function compoundPath(ck: Checker, owner: StaticType | undefined, name: string, loc: A.Loc): boolean {
  const record = owner?.kind === 'named' ? owner.sobject : undefined;
  const f = record && field(ck, record, name);
  if (f?.type !== 'address' && f?.type !== 'location') return false;
  ck.report(`A non foreign key field cannot be referenced in a path expression: ${f.name}`, loc);
  return true;
}

export function newExpr(ck: Checker, e: A.NewExpr, ctx: Ctx): StaticType {
  const t = ck.resolveRef(e.type, ctx.owner);
  const userType = t.kind === 'named' && !!t.user;
  // `new Contact(LastName = 'x')`: SObject field names are not variables; only the values are checked.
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
      // Cases types/196, 203.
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
    // Outside the Fakes, a constructor is the package's: one its API does not list is out of reach, as in the org.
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

/** `new List<SObject>(listOfAccounts)` does not compile: the copy needs a list of the same element type (types/040). */
function copyOfTypedList(ck: Checker, t: StaticType, args: StaticType[], loc: A.Loc) {
  if (t.kind !== 'named' || t.name !== 'List' || args.length !== 1) return;
  const elem = t.args[0];
  const arg = args[0]!;
  if (elem?.kind !== 'named' || elem.name !== 'SObject' || elem.sobject) return;
  if (arg.kind !== 'named' || arg.name !== 'List' || arg.args[0]?.kind !== 'named' || !arg.args[0].sobject) return;
  ck.report(`Invalid initializer type ${formatStatic(arg)} found for ${formatStatic(t)}: expected an Integer or a List of type SObject`, loc);
}

/** `Field = value` in `new Account(...)` (sobjects/006, 011, 023, 032). */
export function sobjectArg(ck: Checker, d: SObjectDescribe, name: string, value: StaticType, arg: A.AssignExpr, ctx: Ctx) {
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

/** Reports an assignment to a field that is neither createable nor updateable (sobjects/032, 033). false if reported. */
export function writeable(ck: Checker, owner: StaticType | undefined, name: string, loc: A.Loc, ctx: Ctx): boolean {
  const native = owner?.kind === 'named' && !owner.sobject && !owner.user ? ck.natives.findClass(owner.name) : undefined;
  if (native && (native.readOnlyFields?.has(name.toLowerCase()) || ck.natives.lineage(native).some((c) => c.getters?.has(name.toLowerCase())))) {
    ck.report(`Variable is not visible: ${native.namespace ? `${native.namespace}.` : ''}${native.name}.${name}`, loc);
    return false;
  }
  if (owner?.kind !== 'named' || !owner.sobject || owner.sobject.partial) return true;
  // A custom metadata record's fields compile as writeable; the org refuses at run time (case metadata/007).
  if (/__mdt$/i.test(owner.sobject.name)) return true;
  const f = field(ck, owner.sobject, name);
  if (!f || isWriteable(f)) return true;
  // A change event's ChangeEventHeader compiles in a class; the org refuses at run time, a test's constructor excepted (cases events/012, tests/Tst_ChangeEventHeader).
  if (f.type === 'complexvalue' && !ctx.scriptBody) return true;
  ck.report(`Field is not writeable: ${owner.sobject.name}.${f.name}`, loc);
  return false;
}

/** The type of `l op r` for the bitwise operators: Boolean for Boolean operands, else the wider integer type; a shift keeps its left operand's type. */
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
      // A Decimal or a String does not compare with a Boolean; through an Object it does (cases ops/121-123).
      const text = (t: StaticType) => isNamed(t, 'Decimal') || isNamed(t, 'String');
      if ((e.op === '==' || e.op === '!=') && ((text(l) && isNamed(r, 'Boolean')) || (isNamed(l, 'Boolean') && text(r)))) ck.report(`Comparison arguments must be compatible types: ${formatStatic(l)}, ${formatStatic(r)}`, e.loc);
      const relational = e.op === '<' || e.op === '<=' || e.op === '>' || e.op === '>=';
      const cls = relational && l.kind === 'named' && !l.user ? ck.natives.findClass(l.name) : undefined;
      if (cls?.noInequality) ck.report(`Inequality operator not allowed for this type: ${cls.namespace ? `${cls.namespace}.` : ''}${cls.name}`, e.loc);
      return named('Boolean');
    }
    case '===':
    case '!==': {
      // core/025, types/016, types/028
      // An Object operand compiles with a primitive on the other side (core/045).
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
    // fallthrough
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

/** instanceof between user classes that is decided at compile time (ops/016, types/014, 022). */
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

/** Whether code owned by `owner` is a Fake's, or an inner class's of one. */
function inFake(owner: UserClass | undefined): boolean {
  for (let c = owner; c; c = c.outer) if (c.stub) return true;
  return false;
}
