// The AccessLevel argument of the Database methods (cases dml/033-038, soql/073, tests/Tst_FieldAccess): checked; SYSTEM_MODE then runs the call without the running user's permissions (docs/explanation/design/principles.md, docs/explanation/design/access.md).

import { ApexException, type NativeContext, type Value } from '@napex/plugin-api';
import { inSystemMode, inUserMode } from './access-mode.ts';

type Overload = { params: string[]; returns: string; impl: (ctx: NativeContext, args: Value[], ...rest: never[]) => Value };

/**
 * The overloads of statics, those with an AccessLevel parameter run in system mode when it is SYSTEM_MODE: the running
 * user's permissions are not checked then. USER_MODE is what every other call is (docs/explanation/design/access.md).
 */
export function withAccessLevels<T extends Record<string, Overload | Overload[]>>(statics: T): T {
  const wrap = (o: Overload): Overload => {
    const at = o.params.indexOf('System.AccessLevel');
    if (at < 0) return o;
    return {
      ...o,
      impl: (ctx, args) => {
        const mode = (args[at] as { v?: { native?: { mode?: string } } } | null)?.v?.native?.mode;
        return mode === 'SYSTEM_MODE' ? inSystemMode(ctx, () => o.impl(ctx, args)) : mode === 'USER_MODE' ? inUserMode(ctx, () => o.impl(ctx, args)) : o.impl(ctx, args);
      },
    };
  };
  return Object.fromEntries(Object.entries(statics).map(([k, v]) => [k, Array.isArray(v) ? v.map(wrap) : wrap(v)])) as T;
}

/**
 * Checks the AccessLevel a Database method was given: null is refused as the org refuses it, and
 * SYSTEM_MODE is refused in anonymous Apex (but not in a test or a component's call). Sharing is not enforced in either mode.
 */
export function checkAccessLevel(ctx: NativeContext, level: Value | undefined, argument: number): void {
  if (level === null || level === undefined) throw new ApexException('System.NullPointerException', `Argument ${argument} cannot be null`);
  if (level.t !== 'Ref') return;
  const mode = (level.v.native as { mode?: string } | undefined)?.mode;
  if (mode === 'SYSTEM_MODE' && !ctx.runningTest() && !ctx.runningLive?.()) {
    throw new ApexException('System.SecurityException', 'Cannot use SYSTEM_MODE access level in anonymous execution of Apex.');
  }
}
