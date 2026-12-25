// getSObjectType() of an Id held as a String (cases core/047, describe/249) and of a List of SObjects: what the schema lists.
import { defineNativeClasses, sobjectTypeValue, type Value } from '@napex/apex-model';
import { typeOfId } from '@napex/org/records';

export const sobjectTypesClasses = defineNativeClasses({
  name: 'apex-classes/sobject-types',
  register(r) {
    r.defineClass('String', {
      namespace: 'System',
      instance: { getSObjectType: { params: [], returns: 'Schema.SObjectType', impl: (ctx, self) => sobjectTypeValue(typeOfId(ctx, (self as { v: string }).v)) } },
    });
    r.defineClass('List', {
      instance: {
        getSObjectType: {
          params: [],
          returns: 'Schema.SObjectType',
          impl: (ctx, self: Value) => {
            const element = self?.t === 'Ref' ? self.v.type.args[0]?.name : undefined;
            const listed = element === undefined ? undefined : ctx.sobject(element);
            return listed ? sobjectTypeValue(listed.name) : null;
          },
        },
      },
    });
  },
});
