// Flow runner: the global variables `$UserRole` (the running user's role fields), `$Label` (the project's custom labels) and `$Flow`. `$Flow.FaultMessage`, `CurrentDate` and `CurrentDateTime` are built; the rest of `$Flow` raises its gap when read.

import { string } from '@napex/plugin-api';
import { flowGap } from './gap.ts';
import type { Read } from './references.ts';

/** A reader for `$UserRole.<field>`: the field of the running user's role, null with no role (case tests/Tst_FlowUserRole). `$UserRole` alone or a relationship off it is a gap. */
export function compileUserRole(element: string, field: string | undefined, deep: boolean): Read {
  if (!field || deep) return (fr) => { throw flowGap(fr, element, `$UserRole${field ? `.${field}` : ''}${deep ? ' relationship' : ''}`); };
  return (fr) => {
    if (!fr.services) throw flowGap(fr, element, `$UserRole.${field}`);
    return fr.services.userRoleField(fr.ctx, field);
  };
}

/** A reader for `$Label.<name>`: the value of the custom label of the project's source (case flow/labels). A namespaced label (`$Label.ns.name`) or a name the source lacks is a gap. */
export function compileLabel(element: string, name: string | undefined, deep: boolean): Read {
  if (!name || deep) return (fr) => { throw flowGap(fr, element, `$Label${name ? `.${name}` : ''}${deep ? ' with a namespace' : ''}`); };
  return (fr) => {
    const value = fr.ctx.customLabel(name);
    if (value === undefined) throw flowGap(fr, element, `$Label.${name}, a label the source lacks`);
    return string(value);
  };
}

/** A reader for `$Flow.<field>`: the message of the fault a fault connector caught last, null before any (cases dml/182, 183); today in the running user's time zone; now. */
export function compileFlowGlobal(element: string, field: string | undefined): Read {
  const lower = field?.toLowerCase();
  if (lower === 'faultmessage') return (fr) => (fr.faultMessage === undefined ? null : string(fr.faultMessage));
  if ((lower === 'currentdate' || lower === 'currentdatetime') && field) {
    return (fr) => {
      if (!fr.services) throw flowGap(fr, element, `$Flow.${field}`);
      const clock = fr.services.flowClock(fr.ctx);
      return lower === 'currentdate' ? clock.date : clock.datetime;
    };
  }
  return (fr) => {
    throw flowGap(fr, element, `$Flow${field ? `.${field}` : ''}`);
  };
}
