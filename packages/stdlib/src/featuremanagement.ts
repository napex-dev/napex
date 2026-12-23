// FeatureManagement (cases featuremgmt/*, orgsmoke/006): checkPermission, a custom permission the running user holds, and the package parameters of source (featuremgmt/008).

import { ApexException, NotImplementedError, boolean, dateValue, definePlugin, integer, meantByBareName, type FeatureParameter, type NativeContext, type NativeMethod, type Value } from '@napex/plugin-api';
import { accessView } from './access-view.ts';
import { parseIsoDate } from './dates.ts';

/**
 * The org raises an UnexpectedException that no catch block can handle for a name it cannot look up (the empty string,
 * a name with a space, a new line or a carriage return, a name ending in `__`). Its message carries an Id that differs
 * on every call, so no case can pin it and the name is a loud gap rather than a synthesized error (docs/explanation/design/principles.md).
 */
const unlookable = (name: string): boolean => name === '' || /[ \n\r]/.test(name) || name.endsWith('__');

type Kind = FeatureParameter['type'];
const PARAMETER_VALUES = { name: 'FeatureParameterValues' };

/** The parameter of the name and type that source defines (case featuremgmt/008): a name it lacks, or has with another type, finds no result. A null name is the org's uncatchable error, a Gap. */
function parameterOf(ctx: NativeContext, name: Value | undefined, kind: Kind): FeatureParameter {
  if (name?.t !== 'String') throw new NotImplementedError('a package parameter of a null name, which the org refuses with an error no catch block handles', ctx.loc);
  const found = parameterNamed(ctx, name.v.toLowerCase());
  if (!found || found.type !== kind) throw new ApexException('System.NoDataFoundException', `Unable to retrieve feature parameter ${name.v}. No results found.`);
  return found;
}

/** The parameter a name means to the calling code: its package's own, else the project's, else the one library's. */
function parameterNamed(ctx: NativeContext, name: string): FeatureParameter | undefined {
  const named = [...ctx.featureParameters()]
    .filter(([key]) => key === name || key.endsWith(`.${name}`))
    .map(([key, parameter]) => ({ namespace: key === name ? null : key.slice(0, -name.length - 1), parameter }));
  if (!named.length) return undefined;
  const meant = meantByBareName(named, (p) => p.namespace, ctx.callerNamespace());
  if (!meant) throw new NotImplementedError(`a feature parameter name two packages have: ${name}`, ctx.loc);
  return meant.parameter;
}

const values = (ctx: NativeContext) => ctx.runState(PARAMETER_VALUES, () => new Map<FeatureParameter, Value>());

/** The value a parameter holds: what the run set, else the one its source starts it at. */
function valueOf(ctx: NativeContext, p: FeatureParameter): Value {
  const held = values(ctx).get(p);
  if (held !== undefined) return held;
  if (p.type === 'Boolean') return boolean(p.value === 'true');
  if (p.type === 'Integer') return integer(Number(p.value));
  return dateValue(parseIsoDate(p.value) ?? 0);
}

/** `setPackage<Kind>Value` and `checkPackage<Kind>Value` of one data type. */
function parameterMethods(kind: Kind): Record<string, NativeMethod[]> {
  return {
    [`setPackage${kind}Value`]: [{
      params: ['String', kind],
      returns: 'void',
      impl: (ctx, [name, value]) => {
        const p = parameterOf(ctx, name, kind);
        if (value === null || value === undefined) throw new NotImplementedError(`a package ${kind.toLowerCase()} parameter set to null`, ctx.loc);
        values(ctx).set(p, value);
        return null;
      },
    }],
    [`checkPackage${kind}Value`]: [{ params: ['String'], returns: kind, impl: (ctx, [name]) => valueOf(ctx, parameterOf(ctx, name, kind)) }],
  };
}

export const featureManagementPlugin = definePlugin({
  name: 'stdlib/featuremanagement',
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
              return boolean(accessView(ctx).hasCustomPermission(name.v));
            },
          },
        ],
      },
    });
  },
});
