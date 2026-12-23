// Site and Network outside a site or community (site/100-104, tests/Tst_SiteOutsideSite). Anonymous Apex is refused; a test method gets null.

import { ApexException, boolean, definePlugin, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import { rowsNamed } from './org-store.ts';

const NOT_IN_SITE = 'That operation is only allowed from within an active site.';

/** The platform's refusal of a Site operation outside a site: the message is bracketed, the display messages are a list. */
function externalUserError(): ApexException {
  const e = new ApexException('Site.ExternalUserCreateException', `[${NOT_IN_SITE}]`);
  e.data = [NOT_IN_SITE];
  return e;
}

/** Outside a site a test method is answered with null, not refused (tests/Tst_SiteOutsideSite). */
function externalUser(ctx: NativeContext): Value {
  if (ctx.runningTest()) return null;
  throw externalUserError();
}

function notInSite(ctx: NativeContext): Value {
  if (ctx.runningTest()) return null;
  throw new ApexException('System.TypeException', NOT_IN_SITE);
}

const stringList = (ctx: NativeContext, xs: string[]): Value => {
  const l = ctx.construct({ name: 'List', args: [{ name: 'String', args: [] }] }, []);
  for (const x of xs) ctx.call(l, 'add', [string(x)]);
  return l;
};

export const sitePlugin = definePlugin({
  name: 'stdlib/site',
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
            // An org with Experience Cloud (a site in source) answers null; one without refuses it.
            // Both were recorded: the default scratch org refuses, a communities scratch org returns null.
            if (rowsNamed(ctx, 'Site').some((s) => (s.fields.get('sitetype')?.value as { v?: unknown } | null)?.v !== 'Visualforce')) return null;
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
          // A String account id that is no Id value ('' or text) is accepted too; the org refuses it the same way (site/104).
          { params: ['User', 'String', 'String'], returns: 'Id', impl: (ctx) => externalUser(ctx) },
          { params: ['User', 'Id'], returns: 'Id', impl: (ctx) => externalUser(ctx) },
          { params: ['User', 'Id', 'String', 'Boolean'], returns: 'Id', impl: (ctx) => externalUser(ctx) },
        ],
        createPortalUser: [
          { params: ['User', 'Id', 'String'], returns: 'Id', impl: (ctx) => notInSite(ctx) },
          { params: ['User', 'Id', 'String', 'Boolean'], returns: 'Id', impl: (ctx) => notInSite(ctx) },
          // A String account id is accepted as for createExternalUser (the controller of a project may hold the account Id in a String).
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
        // Outside a site the members that read the current site give null or an empty text (case site/105).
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
        // Any text is a valid user name outside a site; null is not.
        isValidUsername: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [name]: Value[]) => boolean(name !== null && name !== undefined) },
        setPortalUserAsAuthProvider: { params: ['User', 'Id'], returns: 'void', impl: (ctx: NativeContext) => void notInSite(ctx) },
      },
    });
    // Its constructor is not visible to user code: only the platform raises it.
    r.defineClass('Site.ExternalUserCreateException', {
      namespace: 'System',
      superclass: 'Exception',
      exactConstructors: true,
      constructors: [],
      instance: {
        getDisplayMessages: {
          params: [],
          returns: 'List<String>',
          impl: (ctx, self) => stringList(ctx, (((self as { v: ApexObject }).v.native as { data?: string[] }).data ?? []) as string[]),
        },
      },
    });
  },
});
