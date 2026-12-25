// The package stub: native classes from a managed package's signatures, whose methods return null until a fake overrides them.
import { defineNativeClasses, type NativeClassDef, type NativeConstructor, type NativeContext, type NativeInstanceMethod, type NativeMethod, type NativeProperty, type NativeClasses, type Value } from '@napex/apex-model';
import type { ClassSignature, PackageSignatures } from './signatures.ts';

export function packageStub(sigs: PackageSignatures): NativeClasses {
  return defineNativeClasses({
    name: `stub/${sigs.namespace}`,
    register(r) {
      const define = (cls: ClassSignature, prefix: string) => {
        const name = `${prefix}${cls.name}`;
        r.defineClass(name, classDef(sigs.namespace, cls));
        for (const inner of cls.inner) define(inner, `${name}.`);
      };
      for (const cls of sigs.classes) define(cls, '');
    },
  });
}

const returnsNull = () => null;

function staticProperty(type: string): NativeProperty {
  const key = {};
  const held = (ctx: NativeContext) => ctx.runState(key, () => ({ value: null as Value }));
  return { type, get: (ctx) => held(ctx).value, set: (ctx, value) => void (held(ctx).value = value) };
}

function classDef(namespace: string, cls: ClassSignature): NativeClassDef {
  const statics: Record<string, NativeMethod[]> = {};
  const instance: Record<string, NativeInstanceMethod[]> = {};
  for (const m of cls.methods) {
    const sig = { params: m.params.map((p) => p.type), returns: m.returns };
    if (m.static) (statics[m.name] ??= []).push({ ...sig, impl: returnsNull });
    else (instance[m.name] ??= []).push({ ...sig, impl: returnsNull });
  }
  const fields: Record<string, string> = {};
  const properties: Record<string, NativeProperty> = {};
  for (const p of cls.properties) {
    if (p.static) properties[p.name] = staticProperty(p.type);
    else fields[p.name] = p.type;
  }
  const constructors: NativeConstructor[] = cls.constructors.map((c) => ({ params: c.params.map((p) => p.type), impl: () => {} }));
  return {
    namespace,
    statics,
    instance,
    constructors,
    fields,
    properties,
    extensible: true,
    ...(cls.superclass ? { superclass: cls.superclass } : {}),
    ...(cls.interfaces ? { interfaces: cls.interfaces } : {}),
  };
}
