// DataWeave: DataWeave.Script, DataWeave.Result and the class DataWeaveScriptResource.<name> of each script of source. They type check; running a script is a gap (cases dataweave/*, compile/269, compile/270, namespaced/006-008).

import { NotImplementedError, defineNativeClasses, string, type NativeClasses, type NativeContext } from '@napex/apex-model';

export interface DataWeaveScript {
  name: string;
  namespace?: string;
}

const gap = (feature: string, params: string[], returns: string) => ({
  params,
  returns,
  impl: (ctx: NativeContext): never => {
    throw new NotImplementedError(feature, ctx.loc);
  },
});

export const dataWeaveClasses = defineNativeClasses({
  name: 'apex-classes/dataweave',
  register(r) {
    r.defineClass('dataweave.Script', {
      abstractClass: true,
      namespaceRequired: true,
      documentedMethods: ['createScript', 'execute', 'toString', 'clone'],
      statics: {
        createScript: [
          gap('DataWeave.Script.createScript (running DataWeave)', ['String'], 'dataweave.Script'),
          gap('DataWeave.Script.createScript (running DataWeave)', ['String', 'String'], 'dataweave.Script'),
        ],
      },
      instance: { execute: gap('DataWeave.Script.execute (running DataWeave)', ['Map<String,Object>'], 'dataweave.Result') },
    });
    r.defineClass('dataweave.Result', {
      exactConstructors: true,
      instance: {
        getValue: gap('DataWeave.Result.getValue (running DataWeave)', [], 'Object'),
        getValueAsString: gap('DataWeave.Result.getValueAsString (running DataWeave)', [], 'String'),
      },
    });
  },
});

export function dataWeaveScriptClasses(scripts: readonly DataWeaveScript[], ownNamespace?: string): NativeClasses {
  return defineNativeClasses({
    name: 'apex-classes/dataweave-scripts',
    register(r) {
      for (const { name, namespace = ownNamespace } of scripts) {
        const ofPackage = namespace !== ownNamespace;
        r.defineClass(`DataWeaveScriptResource.${name}`, {
          superclass: 'dataweave.Script',
          aliases: namespace ? [`${namespace}.DataWeaveScriptResource.${name}`] : [],
          exactConstructors: true,
          constructors: [
            {
              params: [],
              impl: (ctx) => {
                if (ofPackage) throw new NotImplementedError(`DataWeave script ${namespace}.${name} of a package`, ctx.loc);
              },
            },
          ],
          instance: { toString: { params: [], returns: 'String', impl: () => string(name) } },
        });
      }
    },
  });
}
