// The package parameters of source: which one a name means, and its value in a run (case featuremgmt/008).

import { NotImplementedError, boolean, dateValue, integer, meantByBareName, type FeatureParameter, type SourceLoc, type Value } from '@napex/apex-model';
import { parseIsoDate } from '@napex/apex-values';
import type { OrgRun } from './run-state.ts';

export function featureParameterNamed(parameters: ReadonlyMap<string, FeatureParameter>, name: string, callerNamespace: string | undefined, loc: SourceLoc): FeatureParameter | undefined {
  const named = [...parameters]
    .filter(([key]) => key === name || key.endsWith(`.${name}`))
    .map(([key, parameter]) => ({ namespace: key === name ? null : key.slice(0, -name.length - 1), parameter }));
  if (!named.length) return undefined;
  const meant = meantByBareName(named, (p) => p.namespace, callerNamespace);
  if (!meant) throw new NotImplementedError(`a feature parameter name two packages have: ${name}`, loc);
  return meant.parameter;
}

export function featureValue(run: OrgRun, p: FeatureParameter): Value {
  const held = run.featureValues.get(p);
  if (held !== undefined) return held;
  if (p.type === 'Boolean') return boolean(p.value === 'true');
  if (p.type === 'Integer') return integer(Number(p.value));
  return dateValue(parseIsoDate(p.value) ?? 0);
}
