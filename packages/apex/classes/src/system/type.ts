// System.Type: the values `Foo.class` and Type.forName produce (cases ops/022-024).

import { ApexException, boolean, newSObject, nullPointer, ref, defineNativeClasses, denotedType, integer, javaHash, string, typeValue, type ApexObject, type ApexType, type NativeContext, type Value } from '@napex/apex-model';


function denotes(self: Value): ApexType {
  const t = self?.t === 'Ref' ? denotedType(self.v) : undefined;
  if (!t) throw new Error('System.Type without a denoted type');
  return t;
}

function typeName(t: ApexType, arg = false): string {
  if (arg && t.name === 'Object' && !t.args.length) return 'ANY';
  return t.args.length ? `${t.name}<${t.args.map((a) => typeName(a, true)).join(',')}>` : t.name;
}

const name = (self: Value) => typeName(denotes(self));

export const typeClasses = defineNativeClasses({
  name: 'apex-classes/type',
  register(r) {
    r.defineClass('Type', {
      namespace: 'System',
      statics: {
        forName: [
          {
            params: ['String'],
            returns: 'Type',
            impl: (ctx, [n]) => {
              if (n?.t !== 'String') throw nullPointer();
              if (/^flow\.interview\./i.test(n.v)) throw new ApexException('System.TypeException', `The configuration of your org has changed, please reload the page.  Missing dependent object: Class: ${n.v[0]!.toUpperCase()}${n.v.slice(1)}`);
              const t = ctx.findType(n.v);
              return t ? typeValue(t) : null;
            },
          },
          {
            params: ['String', 'String'],
            returns: 'Type',
            impl: (ctx, [ns, n]) => {
              if (n?.t !== 'String') throw nullPointer();
              if (ns?.t === 'String' && ns.v !== '') return null;
              const t = ctx.findType(n.v);
              return t ? typeValue(t) : null;
            },
          },
        ],
      },
      instance: {
        getName: { params: [], returns: 'String', impl: (_, self) => string(name(self)) },
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(name(self)) },
        equals: {
          params: ['Object'],
          returns: 'Boolean',
          impl: (_, self, [other]) => {
            const t = other?.t === 'Ref' ? denotedType(other.v as ApexObject) : undefined;
            return boolean(!!t && typeName(t).toLowerCase() === name(self).toLowerCase());
          },
        },
        isAssignableFrom: {
          params: ['Type'],
          returns: 'Boolean',
          impl: (ctx, self, [other]) => {
            if (other === null || other === undefined) throw nullPointer();
            return boolean(ctx.isAssignable(denotes(self), denotes(other)));
          },
        },
        hashCode: { params: [], returns: 'Integer', impl: (_, self) => integer(javaHash(name(self).toLowerCase())) },
        newInstance: {
          params: [],
          returns: 'Object',
          impl: (ctx, self) => {
            const t = denotes(self);
            const describe = ctx.sobject(t.name);
            if (describe) return ref(newSObject(describe));
            return ctx.newInstance(t);
          },
        },
      },
    });
  },
});
