// Flow runner: the global variables `$User.Id` (the running user's Id), `$UserRole` (the running user's role fields), `$Label` (the project's custom labels) and `$Flow`. `$Flow.FaultMessage`, `CurrentDate` and `CurrentDateTime` are built; the rest of `$Flow` raises its gap when read.

import { feature, platformName, referenceName, string } from '@napex/apex-model';
import { flowGap } from '../running/gap.ts';
import type { Build, Read } from '../running/compiled.ts';

export function compileUser(b: Build, element: string, name: string, field: string | undefined, deep: boolean): Read {
  if (field?.toLowerCase() !== 'id' || deep) return b.gap(element, feature`reference to ${referenceName(name)}`);
  return (fr) => fr.host.userId();
}

export function compileUserRole(b: Build, element: string, field: string | undefined, deep: boolean): Read {
  if (!field || deep) return b.gap(element, feature`${referenceName(`$UserRole${field ? `.${field}` : ''}`)}${platformName(deep ? ' relationship' : '')}`);
  return (fr) => fr.host.userRoleField(field);
}

export function compileLabel(b: Build, element: string, name: string | undefined, deep: boolean): Read {
  if (!name || deep) return b.gap(element, feature`${referenceName(`$Label${name ? `.${name}` : ''}`)}${platformName(deep ? ' with a namespace' : '')}`);
  return (fr) => {
    const value = fr.host.customLabel(name);
    if (value === undefined) throw flowGap(fr, element, `$Label.${name}, a label the source lacks`);
    return string(value);
  };
}

export function compileFlowGlobal(b: Build, element: string, field: string | undefined): Read {
  const lower = field?.toLowerCase();
  if (lower === 'faultmessage') return (fr) => (fr.faultMessage === undefined ? null : string(fr.faultMessage));
  if ((lower === 'currentdate' || lower === 'currentdatetime') && field) {
    return (fr) => {
      const clock = fr.host.clock();
      return lower === 'currentdate' ? clock.date : clock.datetime;
    };
  }
  return b.gap(element, platformName(`$Flow${field ? `.${field}` : ''}`));
}
