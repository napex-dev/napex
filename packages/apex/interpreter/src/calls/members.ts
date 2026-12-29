// Reading and writing a class's members: statics, readied once in a run, initializers and properties.

import type * as A from '@napex/apex-parser';
import { type ApexObject, NotImplementedError, type Value, ref, type EnumConstant } from '@napex/apex-model';
import { ClassInfo } from '../program/world.ts';
import type { Frame } from '../program/scope.ts';
import { type InstanceMember, type Member, instanceMember, staticMember } from '../program/names.ts';
import { Run } from '../run/run.ts';
import type { UserClass } from '@napex/apex-type-checker';
import { asUserObject, lineage } from '../program/classes.ts';
import { convert, converter } from '../types/convert.ts';
import { localsFor, nested, runFrame } from './frames.ts';
import { pastInitializer } from '../run/past-gap.ts';
import { staticNamesOf } from '../program/dispatch.ts';
import { fieldKey } from '../program/declarations.ts';
import { literal } from '../operators/literals.ts';

export interface Access {
  readonly type: A.TypeRef;
  read(rt: Run, f: Frame): Value;
  write(rt: Run, f: Frame, v: Value): void;
  prepare?(rt: Run): void;
}

const auto = (prop: A.PropertyDecl): boolean => prop.getter?.body === null && prop.setter?.body === null;

const counted = (access: Access, prop: A.PropertyDecl): Access => ({
  ...access,
  read: (rt, f) => (rt.hits?.property(prop), access.read(rt, f)),
  write: (rt, f, v) => (rt.hits?.property(prop), access.write(rt, f, v)),
});

function instanceAccess({ owner, decl }: InstanceMember, raw: boolean): Access {
  const own = decl.name;
  const inherited = `${owner.decl.name}.${decl.name}`;
  if (!raw && decl.kind === 'Property' && !auto(decl)) {
    return { type: decl.type, read: (rt, f) => readProperty(rt, decl, owner, f.self), write: (rt, f, v) => writeProperty(rt, decl, owner, f.self, v) };
  }
  const storage: Access = {
    type: decl.type,
    read: (_, f) => f.self!.fields.get(f.self!.type.name === owner.name ? own : inherited) ?? null,
    write: (_, f, v) => void f.self!.fields.set(f.self!.type.name === owner.name ? own : inherited, v),
  };
  return !raw && decl.kind === 'Property' ? counted(storage, decl) : storage;
}

function staticAccess(cls: UserClass, decl: A.FieldDecl | A.PropertyDecl, raw: boolean): Access {
  const { name, type } = decl;
  const prepare = (rt: Run) => void statics(rt, cls);
  if (!raw && decl.kind === 'Property' && !auto(decl)) {
    return { type, read: (rt) => readProperty(rt, decl, cls, undefined), write: (rt, _, v) => writeProperty(rt, decl, cls, undefined, v), prepare };
  }
  const storage: Access = {
    type,
    read: (rt) => statics(rt, cls).get(name) ?? null,
    write: (rt, _, v) => void statics(rt, cls).set(name, v),
    prepare,
  };
  return !raw && decl.kind === 'Property' ? counted(storage, decl) : storage;
}

export function accessOf(member: Member): Access {
  const { type } = member;
  switch (member.kind) {
    case 'local': {
      const { locals, slot } = member;
      return { type, read: () => locals[slot]!, write: (_, __, v) => void (locals[slot] = v) };
    }
    case 'constant': {
      const { cls, index } = member;
      return { type, read: (rt) => ref(enumValues(rt, cls)[index]!), write: () => {} };
    }
    case 'static':
      return staticAccess(member.cls, member.decl, member.raw);
    case 'instance':
      return instanceAccess(member.member, member.raw);
  }
}

export const optionalAccess = (member: Member | undefined): Access | undefined => member && accessOf(member);

function instanceFieldAccess(rt: Run, cls: UserClass, key: string): Access | undefined {
  const m = instanceMember(rt.program, cls, key);
  return m && instanceAccess(m, false);
}

export function ready(rt: Run, cls: UserClass): UserClass {
  if (rt.isReady(cls)) return cls;
  const line = lineage(rt.program, cls);
  for (let i = line.length - 1; i >= 0; i--) {
    const c = line[i]!;
    const [gap] = c.decl.unsupported;
    if (gap) throw new NotImplementedError(`${gap.feature} in class ${c.name}`, gap.loc);
    statics(rt, c);
  }
  rt.markReady(cls);
  return cls;
}

export function enumValues(rt: Run, cls: UserClass): ApexObject[] {
  let values = rt.enumsOf(cls);
  if (!values) {
    values = cls.decl.enumConstants.map(({ name }, ordinal) => {
      const native: EnumConstant = { name, ordinal };
      return asUserObject(rt.program, cls, { type: { name: cls.name, args: [] }, fields: new Map(), native });
    });
    rt.holdEnums(cls, values);
  }
  return values;
}

function statics(rt: Run, cls: UserClass): Map<string, Value> {
  const existing = rt.staticsOf(cls);
  if (existing) return existing;
  const held = new Map<string, Value>();
  rt.holdStatics(cls, held);
  for (const name of staticNamesOf(rt.program, cls)) held.set(name, null);
  for (const [name, value] of constantTexts(cls)) held.set(name, value);
  if (cls.decl.initializers.some((i) => i.static)) nested(rt, () => (runInitializers(rt, cls, undefined), null), `Class.${cls.name}`, cls);
  return held;
}

const constantTexts = (cls: UserClass): [string, Value][] =>
  cls.decl.fields.flatMap((f) => {
    if (!f.modifiers.includes('static') || !f.modifiers.includes('final')) return [];
    const init = cls.decl.initializers.find((i) => i.kind !== 'InitBlock' && i.name === f.name);
    return init?.kind === 'FieldInit' && init.value.kind === 'Literal' && init.value.type === 'String' ? [[f.name, literal(init.value)]] : [];
  });

export function runInitializers(rt: Run, cls: UserClass, self: ApexObject | undefined): void {
  const { names, list } = rt.host.initializers(rt, cls.decl, self === undefined);
  if (!list.length) return;
  const targets = initializerTargets(rt, cls, self === undefined);
  const f: Frame = { owner: cls, self, locals: new Array<Value>(names.body.count), ret: null };
  rt.enter(f);
  try {
    for (let i = 0; i < list.length; i++) {
      const code = list[i]!;
      if ('run' in code) {
        code.run(rt, f);
        continue;
      }
      try {
        const v = code.value(rt, f);
        const to = targets[i]!;
        rt.at(code.init.value.loc);
        to.write(rt, f, convert(rt.program, v, to.type.name));
      } catch (err) {
        if (!pastInitializer(rt, err, code.init.value)) throw err;
      }
    }
  } finally {
    rt.leave();
  }
}

function initializerTargets(rt: Run, cls: UserClass, isStatic: boolean): readonly (Access | undefined)[] {
  const info = rt.program.world.info(cls);
  let both = targets.get(info);
  if (!both) targets.set(info, (both = {}));
  const which = isStatic ? 'static' : 'instance';
  if (both[which]) return both[which];
  const found = cls.decl.initializers
    .filter((i) => i.static === isStatic)
    .map((i) => (i.kind === 'InitBlock' ? undefined : isStatic ? optionalAccess(staticMember(cls, i.name)) : instanceFieldAccess(rt, cls, i.name.toLowerCase())));
  both[which] = found;
  return found;
}

const targets = new WeakMap<ClassInfo, { static?: readonly (Access | undefined)[]; instance?: readonly (Access | undefined)[] }>();

const frameName = (prop: A.PropertyDecl, cls: UserClass): string => `Class.${cls.name}.__sfdc_${prop.name}`;

function storage(rt: Run, prop: A.PropertyDecl, cls: UserClass, self: ApexObject | undefined): [Map<string, Value>, string] {
  return self ? [self.fields, fieldKey(self, cls, prop.name)] : [statics(rt, cls), prop.name];
}

export function readProperty(rt: Run, prop: A.PropertyDecl, cls: UserClass, self: ApexObject | undefined, byPlatform = false): Value {
  const [held, key] = storage(rt, prop, cls, self);
  if (!prop.getter) throw new NotImplementedError(`reading write-only property '${prop.name}'`, prop.loc);
  if (!byPlatform || prop.getter.body) rt.hits?.property(prop);
  if (!prop.getter.body) return held.get(key) ?? null;
  const body = rt.host.accessor(rt, prop, prop.getter);
  return converter(prop.type.name)(rt.program, runFrame(rt, body.run, localsFor(rt, body, []), cls, self, frameName(prop, cls)));
}

export function writeProperty(rt: Run, prop: A.PropertyDecl, cls: UserClass, self: ApexObject | undefined, v: Value, byPlatform = false): void {
  const [held, key] = storage(rt, prop, cls, self);
  if (!prop.setter) throw new NotImplementedError(`assigning read-only property '${prop.name}'`, prop.loc);
  if (!byPlatform || prop.setter.body) rt.hits?.property(prop);
  if (!prop.setter.body) return void held.set(key, v);
  const body = rt.host.accessor(rt, prop, prop.setter);
  const locals = localsFor(rt, body, [null]);
  locals[0] = v;
  runFrame(rt, body.run, locals, cls, self, frameName(prop, cls));
}
