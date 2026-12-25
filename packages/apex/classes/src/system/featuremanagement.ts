// FeatureManagement (cases featuremgmt/*, orgsmoke/006): checkPermission, a custom permission the running user holds, and the package parameters of source (featuremgmt/008).

import { programOf } from '@napex/apex-model/host';
import { ApexException, NotImplementedError, boolean, defineNativeClasses, type FeatureParameter, type NativeContext, type NativeMethod, type Value } from '@napex/apex-model';
import { orgRun } from '../apex-host/index.ts';
import { accessView } from '@napex/org/access';
import { featureParameterNamed, featureValue } from '@napex/org/records';

const unlookable = (name: string): boolean => name === '' || /[ \n\r]/.test(name) || name.endsWith('__');

type Kind = FeatureParameter['type'];

function parameterOf(ctx: NativeContext, name: Value | undefined, kind: Kind): FeatureParameter {
  if (name?.t !== 'String') throw new NotImplementedError('a package parameter of a null name, which the org refuses with an error no catch block handles', ctx.loc);
  const found = featureParameterNamed(programOf(ctx).featureParameters(), name.v.toLowerCase(), ctx.callerNamespace(), ctx.loc);
  if (!found || found.type !== kind) throw new ApexException('System.NoDataFoundException', `Unable to retrieve feature parameter ${name.v}. No results found.`);
  return found;
}

function parameterMethods(kind: Kind): Record<string, NativeMethod[]> {
  return {
    [`setPackage${kind}Value`]: [{
      params: ['String', kind],
      returns: 'void',
      impl: (ctx, [name, value]) => {
        const p = parameterOf(ctx, name, kind);
        if (value === null || value === undefined) throw new NotImplementedError(`a package ${kind.toLowerCase()} parameter set to null`, ctx.loc);
        orgRun(ctx).featureValues.set(p, value);
        return null;
      },
    }],
    [`checkPackage${kind}Value`]: [{ params: ['String'], returns: kind, impl: (ctx, [name]) => featureValue(orgRun(ctx), parameterOf(ctx, name, kind)) }],
  };
}

export const featureManagementClasses = defineNativeClasses({
  name: 'apex-classes/featuremanagement',
  register(r) {
    r.defineClass('FeatureManagement', {
      namespace: 'System',
      statics: {
        ...parameterMethods('Boolean'),
        ...parameterMethods('Integer'),
        ...parameterMethods('Date'),
        checkPermission: [
          {
            params: ['String'],
            returns: 'Boolean',
            impl: (ctx, [name]) => {
              if (name === null || name === undefined || name.t !== 'String') return boolean(false);
              if (unlookable(name.v)) throw new NotImplementedError('FeatureManagement.checkPermission for a name the org cannot look up', ctx.loc);
              return boolean(accessView(orgRun(ctx), ctx).hasCustomPermission(name.v));
            },
          },
        ],
      },
    });
  },
});
