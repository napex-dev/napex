// System.Type: the values `Foo.class` and Type.forName produce (cases ops/022-024).

import { ApexException, boolean, newSObject, nullPointer, ref, definePlugin, denotedType, integer, javaHash, string, typeValue, type ApexObject, type ApexType, type NativeContext, type Value } from '@napex/plugin-api';

const nullDereference = () => new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');

function denotes(self: Value): ApexType {
  const t = self?.t === 'Ref' ? denotedType(self.v) : undefined;
  if (!t) throw new Error('System.Type without a denoted type');
  return t;
}

/** As the org prints a Type: `List<Account>`, `Map<String,ANY>` for an Object argument (case ops/040). */
function typeName(t: ApexType, arg = false): string {
  if (arg && t.name === 'Object' && !t.args.length) return 'ANY';
  return t.args.length ? `${t.name}<${t.args.map((a) => typeName(a, true)).join(',')}>` : t.name;
}

const name = (self: Value) => typeName(denotes(self));

export const typePlugin = definePlugin({
  name: 'stdlib/type',
  register(r) {
    r.defineClass('Type', {
      namespace: 'System',
      statics: {
        // Case-insensitive; the result has the class's own spelling (ops/023).
        // A null name is a NullPointerException (inherit/050); `forName(ns, name)` finds the class only without a namespace: the recorded org has no package, so any other namespace finds nothing.
        forName: [
          {
            params: ['String'],
            returns: 'Type',
            impl: (ctx, [n]) => {
              if (n?.t !== 'String') throw nullDereference();
              // A flow's type cannot be looked up by name, whether the flow exists or not (case types/044, 045).
              if (/^flow\.interview\./i.test(n.v)) throw new ApexException('System.TypeException', `The configuration of your org has changed, please reload the page.  Missing dependent object: Class: ${n.v[0]!.toUpperCase()}${n.v.slice(1)}`);
              const t = ctx.findType(n.v);
              return t ? typeValue(t) : null;
            },
          },
          {
            params: ['String', 'String'],
            returns: 'Type',
            impl: (ctx, [ns, n]) => {
              if (n?.t !== 'String') throw nullDereference();
              if (ns?.t === 'String' && ns.v !== '') return null;
              const t = ctx.findType(n.v);
              return t ? typeValue(t) : null;
            },
          },
        ],
      },
      instance: {
        getName: { params: [], returns: 'String', impl: (_, self) => string(name(self)) },
        // Debug prints the name (ops/022).
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(name(self)) },
        equals: {
          params: ['Object'],
          returns: 'Boolean',
          impl: (_, self, [other]) => {
            const t = other?.t === 'Ref' ? denotedType(other.v as ApexObject) : undefined;
            return boolean(!!t && typeName(t).toLowerCase() === name(self).toLowerCase());
          },
        },
        // Whether a value of the argument's type is assignable to this one (case inherit/049).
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
