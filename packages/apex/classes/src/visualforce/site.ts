// Site and Network outside a site or community (site/100-104, tests/Tst_SiteOutsideSite). Anonymous Apex is refused; a test method gets null.

import { ApexException, boolean, defineNativeClasses, string, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { hasCommunitySite } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

const NOT_IN_SITE = 'That operation is only allowed from within an active site.';

function externalUserError(): ApexException {
  const e = new ApexException('Site.ExternalUserCreateException', `[${NOT_IN_SITE}]`);
  e.data = [NOT_IN_SITE];
  return e;
}

function externalUser(ctx: NativeContext): Value {
  if (ctx.runningTest()) return null;
  throw externalUserError();
}

function notInSite(ctx: NativeContext): Value {
  if (ctx.runningTest()) return null;
  throw new ApexException('System.TypeException', NOT_IN_SITE);
}

export const siteClasses = defineNativeClasses({
  name: 'apex-classes/site',
  register(r) {
    r.defineClass('Network', {
      namespace: 'System',
      statics: {
        communitiesLanding: { params: [], returns: 'PageReference', impl: () => null },
        forwardToAuthPage: { params: ['String', 'String'], returns: 'PageReference', impl: () => null },
        createExternalUserAsync: {
          params: ['User', 'Contact', 'Account'],
          returns: 'String',
          impl: (ctx) => {
            if (hasCommunitySite(orgRun(ctx))) return null;
            throw new ApexException(
              'System.NoAccessException',
              'Insufficient Privileges: You do not have the level of access necessary to perform the operation you requested. Please contact the owner of the record or your administrator if access is necessary.',
            );
          },
        },
        getNetworkId: { params: [], returns: 'Id', impl: () => null },
      },
    });
    r.defineClass('Site', {
      namespace: 'System',
      statics: {
        createExternalUser: [
          { params: ['User', 'Id', 'String'], returns: 'Id', impl: (ctx) => externalUser(ctx) },
          { params: ['User', 'String', 'String'], returns: 'Id', impl: (ctx) => externalUser(ctx) },
          { params: ['User', 'Id'], returns: 'Id', impl: (ctx) => externalUser(ctx) },
          { params: ['User', 'Id', 'String', 'Boolean'], returns: 'Id', impl: (ctx) => externalUser(ctx) },
        ],
        createPortalUser: [
          { params: ['User', 'Id', 'String'], returns: 'Id', impl: (ctx) => notInSite(ctx) },
          { params: ['User', 'Id', 'String', 'Boolean'], returns: 'Id', impl: (ctx) => notInSite(ctx) },
          { params: ['User', 'String', 'String'], returns: 'Id', impl: (ctx) => notInSite(ctx) },
          { params: ['User', 'String', 'String', 'Boolean'], returns: 'Id', impl: (ctx) => notInSite(ctx) },
        ],
        changePassword: { params: ['String', 'String', 'String'], returns: 'PageReference', impl: () => null },
        isPasswordExpired: { params: [], returns: 'Boolean', impl: () => boolean(false) },
        setExperienceId: {
          params: ['String'], returns: 'void', impl: () => {
            throw new ApexException('System.RequiredFeatureMissingException', 'This method can be invoked only from within a community.');
          },
        },
        forgotPassword: { params: ['String'], returns: 'Boolean', impl: () => boolean(false) },
        login: { params: ['String', 'String', 'String'], returns: 'PageReference', impl: () => null },
        getName: { params: [], returns: 'String', impl: () => null },
        getSiteId: { params: [], returns: 'Id', impl: () => null },
        isLoginEnabled: { params: [], returns: 'Boolean', impl: () => boolean(false) },
        getPathPrefix: { params: [], returns: 'String', impl: () => string('') },
        getAdminEmail: { params: [], returns: 'String', impl: () => null },
        getAdminId: { params: [], returns: 'Id', impl: () => null },
        getDomain: { params: [], returns: 'String', impl: () => null },
        getMasterLabel: { params: [], returns: 'String', impl: () => null },
        getOriginalUrl: { params: [], returns: 'String', impl: () => null },
        getSiteType: { params: [], returns: 'String', impl: () => null },
        getBaseUrl: { params: [], returns: 'String', impl: () => string('') },
        getBaseCustomUrl: { params: [], returns: 'String', impl: () => string('') },
        getBaseRequestUrl: { params: [], returns: 'String', impl: () => string('') },
        getBaseSecureUrl: { params: [], returns: 'String', impl: () => string('') },
        getErrorDescription: { params: [], returns: 'String', impl: () => string('') },
        getErrorMessage: { params: [], returns: 'String', impl: () => string('') },
        getTemplate: { params: [], returns: 'PageReference', impl: (ctx: NativeContext) => ctx.construct({ name: 'PageReference', args: [] }, [string('/site/SiteTemplate.apexp')]) },
        isRegistrationEnabled: { params: [], returns: 'Boolean', impl: () => boolean(false) },
        isValidUsername: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [name]: Value[]) => boolean(name !== null && name !== undefined) },
        setPortalUserAsAuthProvider: { params: ['User', 'Id'], returns: 'void', impl: (ctx: NativeContext) => void notInSite(ctx) },
      },
    });
    r.defineClass('Site.ExternalUserCreateException', {
      namespace: 'System',
      superclass: 'Exception',
      exactConstructors: true,
      constructors: [],
      instance: {
        getDisplayMessages: {
          params: [],
          returns: 'List<String>',
          impl: (ctx, self) => ctx.listOf('String', ((((self as { v: ApexObject }).v.native as { data?: string[] }).data ?? []) as string[]).map(string)),
        },
      },
    });
  },
});
