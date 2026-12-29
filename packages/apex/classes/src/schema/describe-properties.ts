import { ref, string, type NativeClassDef, type NativeContext, type NativeInstanceMethod, type Value } from '@napex/apex-model';

type Getters = NonNullable<NativeClassDef['getters']>;
type Methods = Record<string, NativeInstanceMethod>;

export function readAsProperties(instance: Methods): { instance: Methods; getters: Getters } {
  const getters: Getters = {};
  for (const [method, { returns, impl }] of Object.entries(instance)) {
    const name = /^(?:get|is)([A-Z]\w*)$/.exec(method)?.[1];
    if (name) getters[name] = { type: returns, get: (self, ctx) => impl(ctx, ref(self), []) ?? null };
  }
  return { instance, getters };
}

export function printedAs(type: string, members: string, instance: Methods): Methods {
  const methods = new Map(Object.entries(instance).map(([name, method]) => [name.toLowerCase(), method]));
  const toString = (ctx: NativeContext, self: Value): Value => {
    const stated = members.split(' ').map((member) => `${member}=${ctx.toString(methods.get(member.toLowerCase())!.impl(ctx, self, []) ?? null)};`);
    return string(`Schema.${type}[${stated.join('')}]`);
  };
  return { ...instance, toString: { params: [], returns: 'String', impl: toString } };
}
