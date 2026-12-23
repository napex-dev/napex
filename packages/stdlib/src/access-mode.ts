// The mode a call runs in: system mode checks none of the running user's permissions, explicit user mode checks more (docs/explanation/design/access.md).

import { RUN_AS_STATE, SYSTEM_MODE_STATE, USER_MODE_STATE, type NativeContext, type RunAsState } from '@napex/plugin-api';

const depthOf = (ctx: NativeContext, key: object): { depth: number } => ctx.runState(key, () => ({ depth: 0 }));

function within<T>(ctx: NativeContext, key: object, fn: () => T): T {
  const state = depthOf(ctx, key);
  state.depth++;
  try {
    return fn();
  } finally {
    state.depth--;
  }
}

/** Runs `fn` in system mode, which checks no permission of the running user. */
export const inSystemMode = <T>(ctx: NativeContext, fn: () => T): T => within(ctx, SYSTEM_MODE_STATE, fn);

/** Runs `fn` in explicit user mode (`as user`, WITH USER_MODE, AccessLevel.USER_MODE), where an administrator is held to custom field permissions too (docs/explanation/design/access.md). */
export const inUserMode = <T>(ctx: NativeContext, fn: () => T): T => within(ctx, USER_MODE_STATE, fn);

/** Whether the call runs in system mode: `as system`, WITH SYSTEM_MODE or AccessLevel.SYSTEM_MODE. */
export const systemMode = (ctx: NativeContext): boolean => depthOf(ctx, SYSTEM_MODE_STATE).depth > 0;

const SECURITY_ENFORCED_STATE: object = { name: 'SecurityEnforced' };

/** Runs `fn` as a query WITH SECURITY_ENFORCED, which checks the user's object and field permissions whatever the class's version. */
export const inSecurityEnforced = <T>(ctx: NativeContext, fn: () => T): T => within(ctx, SECURITY_ENFORCED_STATE, fn);

export const securityEnforced = (ctx: NativeContext): boolean => depthOf(ctx, SECURITY_ENFORCED_STATE).depth > 0;

/** The first API version whose SOQL, SOSL and DML run in user mode when they name none. */
const USER_MODE_BY_DEFAULT = 67;

/**
 * Whether a statement that names no mode runs in system mode: the class that holds it has an API version below 67
 * (case tests/Tst_ApiVersionAccess). Such a statement checks no object or field permission; sharing still applies unless the class is `without sharing`.
 * A class with no known version, the anonymous script and a trigger (whose version is not read) run in the current one.
 */
export const systemByVersion = (ctx: NativeContext): boolean => (ctx.callerApiVersion() ?? Infinity) < USER_MODE_BY_DEFAULT && depthOf(ctx, USER_MODE_STATE).depth === 0;

/** Whether the call runs in explicit user mode, or inside a `runAs` block, where a call with no mode is checked as user mode (case tests/Tst_AdminUserMode). */
export const strictMode = (ctx: NativeContext): boolean => depthOf(ctx, USER_MODE_STATE).depth > 0 || ctx.runState(RUN_AS_STATE, (): RunAsState => ({ users: [] })).users.length > 0;
