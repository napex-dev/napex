import { ApexException, NotImplementedError, defineNativeClasses, type NativeClassDef } from '@napex/apex-model';
import { immutableCopy } from '@napex/apex-values';

import { gapConstructors } from '../system/exceptions.ts';
import { ENUMS } from './connectapi-enums.ts';
import { builtNow, emptyOutputJson, gapJson, shapes, valueMethods, type ValueShape } from './value-behaviour.ts';
import { INPUTS, OUTPUTS } from './value-types.ts';

const INHERITED = ['clone', 'getInaccessibleFields'];
const EXCEPTIONS = {
  ConnectApiException: { listed: ['getErrorCode'], hidden: [['String', 'String']] },
  NotFoundException: { listed: [], hidden: [] },
  RateLimitException: { listed: ['getErrorCode'], hidden: [['String', 'String']] },
};

function valueClass(shape: ValueShape): NativeClassDef {
  const declared = Object.entries(shape.properties).flatMap(([name, { type }]) => (type ? [[name, type] as const] : []));
  return {
    fields: Object.fromEntries(declared),
    instance: valueMethods(shape),
    exactConstructors: true,
    documentedMethods: [],
    constructors: [{
      params: [],
      impl: (ctx, self) => {
        if (!shape.output) return;
        if (!ctx.runningTest()) throw new ApexException('System.UnsupportedOperationException', `${shape.name} cannot be constructed directly outside of a test`);
        if (!Object.keys(shape.properties).length) throw new NotImplementedError(`new ${shape.name} in a test`, ctx.loc);
        self.native = builtNow(ctx);
      },
    }],
    json: shape.output ? emptyOutputJson : gapJson,
    copy: immutableCopy,
  };
}

export const connectApiClasses = defineNativeClasses({
  name: 'apex-classes/connectapi',
  register(r) {
    for (const [types, output] of [[OUTPUTS, true], [INPUTS, false]] as const) {
      for (const [type, properties] of Object.entries(types)) {
        const shape: ValueShape = { name: `ConnectApi.${type}`, output, properties };
        shapes.set(shape.name, shape);
        r.defineClass(shape.name, valueClass(shape));
      }
    }
    for (const [name, values] of Object.entries(ENUMS)) r.defineClass(`ConnectApi.${name}`, { enumValues: values, nullNamesNoConstant: true, json: gapJson });
    for (const [name, { listed, hidden }] of Object.entries(EXCEPTIONS)) {
      const constructors = gapConstructors(`ConnectApi.${name}`);
      const hiddenConstructors = [...constructors.map((c) => c.params), ...hidden];
      r.defineClass(`ConnectApi.${name}`, { superclass: 'Exception', exactConstructors: true, constructors, hiddenConstructors, documentedMethods: [...INHERITED, ...listed] });
    }
  },
});
