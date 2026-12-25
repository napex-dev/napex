// Flow runner: the global variables `$UserRole` (the running user's role fields), `$Label` (the project's custom labels) and `$Flow`. `$Flow.FaultMessage`, `CurrentDate` and `CurrentDateTime` are built; the rest of `$Flow` raises its gap when read.

import { string } from '@napex/apex-model';
import { flowGap } from '../running/gap.ts';
import type { Read } from '../running/compiled.ts';

export function compileUserRole(element: string, field: string | undefined, deep: boolean): Read {
  if (!field || deep) return (fr) => { throw flowGap(fr, element, `$UserRole${field ? `.${field}` : ''}${deep ? ' relationship' : ''}`); };
  return (fr) => fr.host.userRoleField(field);
}

export function compileLabel(element: string, name: string | undefined, deep: boolean): Read {
  if (!name || deep) return (fr) => { throw flowGap(fr, element, `$Label${name ? `.${name}` : ''}${deep ? ' with a namespace' : ''}`); };
  return (fr) => {
    const value = fr.host.customLabel(name);
    if (value === undefined) throw flowGap(fr, element, `$Label.${name}, a label the source lacks`);
    return string(value);
  };
}

export function compileFlowGlobal(element: string, field: string | undefined): Read {
  const lower = field?.toLowerCase();
  if (lower === 'faultmessage') return (fr) => (fr.faultMessage === undefined ? null : string(fr.faultMessage));
  if ((lower === 'currentdate' || lower === 'currentdatetime') && field) {
    return (fr) => {
      const clock = fr.host.clock();
      return lower === 'currentdate' ? clock.date : clock.datetime;
    };
  }
  return (fr) => {
    throw flowGap(fr, element, `$Flow${field ? `.${field}` : ''}`);
  };
}
