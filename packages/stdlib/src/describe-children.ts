// Schema child relationships (case describe/015): getChildRelationships() of a DescribeSObjectResult and the getters of Schema.ChildRelationship, from the org's mirror.

import { NotImplementedError, boolean, definePlugin, ref, sobjectFieldValue, sobjectTypeValue, string, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';

import { identityMethods } from './describe-identity.ts';

const CHILD_RELATIONSHIP = 'Schema.ChildRelationship';

type Child = NonNullable<SObjectDescribe['childRelationships']>[number];

const childOf = (self: Value) => (self as { t: 'Ref'; v: { native: Child } }).v.native;

/** The `Schema.ChildRelationship` list of an object's describe. A schema that lists only some children is a Gap. */
export function childRelationshipsValue(ctx: NativeContext, d: SObjectDescribe): Value {
  if (!d.childRelationships || d.partialChildren) throw new NotImplementedError(`the child relationships of ${d.name}, which the schema lists only in part`, ctx.loc);
  const list = ctx.construct({ name: 'List', args: [{ name: CHILD_RELATIONSHIP, args: [] }] }, []);
  for (const child of d.childRelationships) ctx.call(list, 'add', [ref({ type: { name: CHILD_RELATIONSHIP, args: [] }, fields: new Map(), native: child })]);
  return list;
}

export const describeChildrenPlugin = definePlugin({
  name: 'stdlib/describe-children',
  register(r) {
    r.defineClass('ChildRelationship', {
      namespace: 'Schema',
      instance: {
        ...identityMethods((self) => `${childOf(self).childSObject}.${childOf(self).field}.${childOf(self).relationshipName}`.toLowerCase()),
        getChildSObject: { params: [], returns: 'Schema.SObjectType', impl: (_, self) => sobjectTypeValue(childOf(self).childSObject) },
        getField: { params: [], returns: 'Schema.SObjectField', impl: (ctx, self) => {
            const c = childOf(self);
            if (!c.field) throw new NotImplementedError(`the field of the child relationship ${c.childSObject}, which the schema lacks`, ctx.loc);
            return sobjectFieldValue(c.childSObject, c.field);
          } },
        getRelationshipName: { params: [], returns: 'String', impl: (_, self) => (childOf(self).relationshipName ? string(childOf(self).relationshipName!) : null) },
        isCascadeDelete: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!childOf(self).cascadeDelete) },
        isRestrictedDelete: { params: [], returns: 'Boolean', impl: (_, self) => boolean(!!childOf(self).restrictedDelete) },
        isDeprecatedAndHidden: { params: [], returns: 'Boolean', impl: () => boolean(false) },
      },
    });
  },
});
