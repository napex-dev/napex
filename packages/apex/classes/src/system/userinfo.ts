// UserInfo: the native class over the running user and organization (cases userinfo/*, tests/Tst_RunAs).
import { ApexException, NotImplementedError, boolean, defineNativeClasses, string, type NativeContext, type Value } from '@napex/apex-model';
import { organizationName, inRunAs, ORGANIZATION_ID, runningUserId, runningTimeZone, runningLanguage, userField } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import { timeZoneValue } from '@napex/apex-values';

const text = (v: Value): string => (v?.t === 'String' ? v.v : '');

export const userInfoClasses = defineNativeClasses({
  name: 'apex-classes/userinfo',
  register(r) {
    const getter = (field: string, member: string, returns: string) => [{ params: [], returns, impl: (ctx: NativeContext) => userField(orgRun(ctx), field, member, ctx.loc) }];
    r.defineClass('UserInfo', {
      namespace: 'System',
      statics: {
        getUserId: [{ params: [], returns: 'String', impl: (ctx) => string(runningUserId(orgRun(ctx))) }],
        getLanguage: [{ params: [], returns: 'String', impl: (ctx) => string(runningLanguage(orgRun(ctx), ctx.loc)) }],
        getTimeZone: [{ params: [], returns: 'TimeZone', impl: (ctx) => timeZoneValue(ctx, runningTimeZone(orgRun(ctx), ctx.loc)) }],
        getLocale: [
          {
            params: [],
            returns: 'String',
            impl: (ctx) => {
              return inRunAs(orgRun(ctx)) ? userField(orgRun(ctx), 'LocaleSidKey', 'getLocale', ctx.loc) : string(ctx.user().locale);
            },
          },
        ],
        getOrganizationId: [{ params: [], returns: 'String', impl: () => string(ORGANIZATION_ID) }],
        isCurrentUserLicensed: [
          {
            params: ['String'],
            returns: 'Boolean',
            impl: () => {
              throw new ApexException('System.TypeException', 'Managed Package corresponding to namespace prefix not found');
            },
          },
        ],
        getDefaultCurrency: [
          {
            params: [],
            returns: 'String',
            impl: (ctx) => {
              if (ctx.orgSettings().multiCurrency) throw new NotImplementedError('UserInfo.getDefaultCurrency() in a multi-currency org (no recording covers it)', ctx.loc);
              return string(ctx.user().currency ?? 'USD');
            },
          },
        ],
        isMultiCurrencyOrganization: [
          {
            params: [],
            returns: 'Boolean',
            impl: (ctx) => {
              const multi = ctx.orgSettings().multiCurrency;
              if (multi === undefined) throw new NotImplementedError('org setting multiCurrency is not read in this run (the schema carries no value): pass its flag, on the command line or in .napexrc', ctx.loc, 'project-data');
              if (multi) throw new NotImplementedError('UserInfo.isMultiCurrencyOrganization() in a multi-currency org (no recording covers it)', ctx.loc);
              return boolean(false);
            },
          },
        ],
        getUserName: getter('Username', 'getUserName', 'String'),
        getProfileId: getter('ProfileId', 'getProfileId', 'String'),
        getUserRoleId: getter('UserRoleId', 'getUserRoleId', 'String'),
        getFirstName: getter('FirstName', 'getFirstName', 'String'),
        getLastName: getter('LastName', 'getLastName', 'String'),
        getUserEmail: getter('Email', 'getUserEmail', 'String'),
        getUiThemeDisplayed: [{ params: [], returns: 'String', impl: () => string('Theme3') }],
        getUiTheme: [{ params: [], returns: 'String', impl: () => string('Theme3') }],
        getUserType: [
          {
            params: [],
            returns: 'String',
            impl: (ctx) => {
              const type = userField(orgRun(ctx), 'UserType', 'getUserType', ctx.loc);
              return type?.t === 'String' ? type : string('Standard');
            },
          },
        ],
        getSessionId: [{ params: [], returns: 'String', impl: (ctx) => string(`${ORGANIZATION_ID.slice(0, 15)}!${ctx.runningTest() ? 'ApexTestSession' : 'NAPEX_LOCAL_SESSION_TOKEN'}`) }],
        getOrganizationName: [
          {
            params: [],
            returns: 'String',
            impl: (ctx) => {
              const name = organizationName(orgRun(ctx));
              if (name) return name;
              throw new NotImplementedError(`UserInfo.getOrganizationName, as the run has no Organization row`, ctx.loc);
            },
          },
        ],
        getName: [
          {
            params: [],
            returns: 'String',
            impl: (ctx) => {
              const first = text(userField(orgRun(ctx), 'FirstName', 'getName', ctx.loc));
              return string(first ? `${first} ${text(userField(orgRun(ctx), 'LastName', 'getName', ctx.loc))}` : text(userField(orgRun(ctx), 'LastName', 'getName', ctx.loc)));
            },
          },
        ],
      },
    });
  },
});
