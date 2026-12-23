// The package stub: native classes generated from a managed package's
// signatures. Every method returns null and every constructor does nothing, as
// docs/explanation/design/project.md asks. A fake (the user's Apex
// under the package's namespace) overrides the members it declares
// (docs/explanation/design/project.md).

import { definePlugin, type NativeClassDef, type NativeConstructor, type NativeInstanceMethod, type NativeMethod, type Plugin } from '@napex/plugin-api';
import type { ClassSignature, PackageSignatures } from './signatures.ts';

/** A plugin that registers the package stub for one package's signatures. */
export function stubPlugin(sigs: PackageSignatures): Plugin {
  return definePlugin({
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

function classDef(namespace: string, cls: ClassSignature): NativeClassDef {
  const statics: Record<string, NativeMethod[]> = {};
  const instance: Record<string, NativeInstanceMethod[]> = {};
  for (const m of cls.methods) {
    const sig = { params: m.params.map((p) => p.type), returns: m.returns };
    if (m.static) (statics[m.name] ??= []).push({ ...sig, impl: returnsNull });
    else (instance[m.name] ??= []).push({ ...sig, impl: returnsNull });
  }
  const constructors: NativeConstructor[] = cls.constructors.map((c) => ({ params: c.params.map((p) => p.type), impl: () => {} }));
  return {
    namespace,
    statics,
    instance,
    constructors,
    // Fakes extend their stub implicitly; Apex code may extend a virtual package class too.
    extensible: true,
    ...(cls.superclass ? { superclass: cls.superclass } : {}),
  };
}
