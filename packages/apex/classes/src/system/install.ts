// Test.testInstall and Test.testUninstall with the contexts they hand the handlers (cases tests/Tst_TestInstall, Tst_TestUninstall): a fresh install, an upgrade from a version, a push upgrade, an uninstall.

import { ApexException, boolean, defineNativeClasses, string, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { immutableCopy } from '@napex/apex-values';
import { ORGANIZATION_ID, runningUserId } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

interface InstallState {
  previous: Value;
  push: boolean;
}

const stateOf = (self: Value): InstallState => (self as { v: ApexObject }).v.native as InstallState;

function testInstall(ctx: NativeContext, handler: Value, previous: Value, push: boolean): Value {
  if (handler === null) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
  const install = ctx.newObject({ name: 'InstallContext', args: [] }, { previous, push } satisfies InstallState);
  ctx.call(handler, 'onInstall', [install]);
  return null;
}

function testUninstall(ctx: NativeContext, handler: Value): Value {
  if (handler === null) {
    const error = new ApexException('System.NullPointerException', 'Null script passed into Test.testUninstall()');
    error.systemCode = true;
    throw error;
  }
  ctx.call(handler, 'onUninstall', [ctx.newObject({ name: 'UninstallContext', args: [] }, {})]);
  return null;
}

export const installClasses = defineNativeClasses({
  name: 'apex-classes/install',
  register(r) {
    r.defineClass('InstallHandler', { namespace: 'System' });
    r.defineClass('InstallContext', {
      namespace: 'System',
      copy: immutableCopy,
      instance: {
        isUpgrade: { params: [], returns: 'Boolean', impl: (_, self) => boolean(stateOf(self).previous !== null) },
        isPush: { params: [], returns: 'Boolean', impl: (_, self) => boolean(stateOf(self).push) },
        previousVersion: { params: [], returns: 'Version', impl: (_, self) => stateOf(self).previous },
        organizationId: { params: [], returns: 'Id', impl: () => string(ORGANIZATION_ID) },
        installerId: { params: [], returns: 'Id', impl: (ctx) => string(runningUserId(orgRun(ctx))) },
      },
    });
    r.defineClass('UninstallHandler', { namespace: 'System' });
    r.defineClass('UninstallContext', {
      namespace: 'System',
      copy: immutableCopy,
      instance: {
        organizationId: { params: [], returns: 'Id', impl: () => string(ORGANIZATION_ID) },
        uninstallerId: { params: [], returns: 'Id', impl: (ctx) => string(runningUserId(orgRun(ctx))) },
      },
    });
    r.defineClass('Test', {
      namespace: 'System',
      statics: {
        testUninstall: { params: ['UninstallHandler'], returns: 'void', impl: (ctx, [handler]) => testUninstall(ctx, handler ?? null) },
        testInstall: [
          { params: ['InstallHandler', 'Version'], returns: 'void', impl: (ctx, [handler, previous]) => testInstall(ctx, handler ?? null, previous ?? null, false) },
          { params: ['InstallHandler', 'Version', 'Boolean'], returns: 'void', impl: (ctx, [handler, previous, push]) => testInstall(ctx, handler ?? null, previous ?? null, push?.t === 'Boolean' && push.v) },
        ],
      },
    });
  },
});
