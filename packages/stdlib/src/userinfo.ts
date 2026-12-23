// UserInfo (cases userinfo/001, tests/Tst_RunAs). The running user and the organization have fixed local Ids: the org's
// own are not known to the runtime, and a test cannot tell them from any other (it compares them, assigns them, never
// prints them). Inside a `System.runAs` block the user is the block's; what the org says about a user (name, profile,
// locale...) comes from the user's record in the run's org. The user every run starts as has one when the mirror's `records/User.json`
// lists the user that built the mirror (`runningUser`); without it those getters are a gap (cases userinfo/006, 007).

import { ApexException, NotImplementedError, RUN_AS_STATE, boolean, definePlugin, idSuffix, string, type NativeContext, type RunAsState, type Value } from '@napex/plugin-api';
import { orgStore, rowsNamed } from './org-store.ts';
import { USER_ID_RANGE } from './record-store.ts';
import { timeZoneValue } from './timezone.ts';

const id18 = (id15: string): string => id15 + idSuffix(id15);

/** The user every run executes as: a User key prefix, then the user range (seeded Ids use `5B1`, DML `5B0`). */
export const RUNNING_USER_ID = id18(`005${USER_ID_RANGE}000000001`);
export const ORGANIZATION_ID = id18(`00D${USER_ID_RANGE}000000001`);

/** The Id of the user the transaction runs as: the run's own user, or the one a preview chose. */
export const ownUserId = (ctx: NativeContext): string => ctx.user().id ?? RUNNING_USER_ID;

/** The Id of the user the code runs as now: the innermost `runAs` block's, else the transaction's own. */
export function runningUserId(ctx: NativeContext): string {
  const users = ctx.runState(RUN_AS_STATE, (): RunAsState => ({ users: [] })).users;
  return (users.length ? users[users.length - 1] : undefined) ?? ownUserId(ctx);
}

/**
 * The time zone of the user the code runs as now: the run's own user's, or inside a `runAs` block the block user's
 * TimeZoneSidKey (case tests/Tst_B4_CronTimeZone). Datetime formatting inside such a block still uses the run's zone: not recorded.
 */
export function runningTimeZone(ctx: NativeContext): string {
  const users = ctx.runState(RUN_AS_STATE, (): RunAsState => ({ users: [] })).users;
  if (!users.length) return ctx.user().timeZone;
  const zone = userField(ctx, 'TimeZoneSidKey', 'getTimeZone');
  if (zone?.t !== 'String') throw new NotImplementedError('the time zone of a runAs user whose record has no TimeZoneSidKey', ctx.loc);
  return zone.v;
}

/** The locale of the user the code runs as now: the run's own user's, or inside a `runAs` block the block user's LocaleSidKey (case tests/Tst_NumberFormatLocale). */
export function runningLocale(ctx: NativeContext): string {
  const users = ctx.runState(RUN_AS_STATE, (): RunAsState => ({ users: [] })).users;
  if (!users.length) return ctx.user().locale;
  const locale = userField(ctx, 'LocaleSidKey', 'getLocale');
  if (locale?.t !== 'String') throw new NotImplementedError('the locale of a runAs user whose record has no LocaleSidKey', ctx.loc);
  return locale.v;
}

/** The language of the user the code runs as now: the run's own user's, or inside a `runAs` block the block user's LanguageLocaleKey (case tests/Tst_TranslatedLabels). */
export function runningLanguage(ctx: NativeContext): string {
  const users = ctx.runState(RUN_AS_STATE, (): RunAsState => ({ users: [] })).users;
  if (!users.length) return ctx.user().language ?? 'en_US';
  const language = userField(ctx, 'LanguageLocaleKey', 'getLanguage');
  return language?.t === 'String' ? language.v : 'en_US';
}

/** A field of the running user's record in the run's org. */
function userField(ctx: NativeContext, field: string, member: string): Value {
  const row = orgStore(ctx).records.get(runningUserId(ctx));
  if (!row) throw new NotImplementedError(`UserInfo.${member}, as the run has no record of the running user. Name it with --user-name`, ctx.loc);
  return row.fields.get(field.toLowerCase())?.value ?? null;
}

const text = (v: Value): string => (v?.t === 'String' ? v.v : '');

export const userInfoPlugin = definePlugin({
  name: 'stdlib/userinfo',
  register(r) {
    const getter = (field: string, member: string, returns: string) => [{ params: [], returns, impl: (ctx: NativeContext) => userField(ctx, field, member) }];
    r.defineClass('UserInfo', {
      namespace: 'System',
      statics: {
        // These return a String in the org: a call of f(Id) and f(String) with one picks f(String) (case objects/100).
        getUserId: [{ params: [], returns: 'String', impl: (ctx) => string(runningUserId(ctx)) }],
        getLanguage: [{ params: [], returns: 'String', impl: (ctx) => string(runningLanguage(ctx)) }],
        getTimeZone: [{ params: [], returns: 'TimeZone', impl: (ctx) => timeZoneValue(ctx, runningTimeZone(ctx)) }],
        // The run's own user has the run's locale (--locale); a runAs user's comes from the user's record.
        getLocale: [
          {
            params: [],
            returns: 'String',
            impl: (ctx) => {
              const inRunAs = ctx.runState(RUN_AS_STATE, (): RunAsState => ({ users: [] })).users.length > 0;
              return inRunAs ? userField(ctx, 'LocaleSidKey', 'getLocale') : string(ctx.user().locale);
            },
          },
        ],
        getOrganizationId: [{ params: [], returns: 'String', impl: () => string(ORGANIZATION_ID) }],
        // userinfo/011: the org refuses every namespace but an installed package's, and a run has none installed.
        isCurrentUserLicensed: [
          {
            params: ['String'],
            returns: 'Boolean',
            impl: () => {
              throw new ApexException('System.TypeException', 'Managed Package corresponding to namespace prefix not found');
            },
          },
        ],
        // userinfo/012: the org's currency in a single-currency org (USD, or `--currency`). A multi-currency org answers the user's own setting: no recording.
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
        // userinfo/009: false in the recorded org. A multi-currency org has no recording (the setting is one-way, with no variant), so true is a Gap.
        isMultiCurrencyOrganization: [
          {
            params: [],
            returns: 'Boolean',
            impl: (ctx) => {
              const multi = ctx.orgSettings().multiCurrency;
              if (multi === undefined) throw new NotImplementedError('org setting multiCurrency is not read in this run (the schema carries no value): pass its flag, on the command line or in .napexrc', ctx.loc);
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
        // tests/Tst_UserInfoTheme: a test sees Theme3 and Standard for every user; the session Id is the org Id, "!" and a token.
        getUiThemeDisplayed: [{ params: [], returns: 'String', impl: () => string('Theme3') }],
        getUiTheme: [{ params: [], returns: 'String', impl: () => string('Theme3') }],
        getUserType: [
          {
            params: [],
            returns: 'String',
            impl: (ctx) => {
              const type = userField(ctx, 'UserType', 'getUserType');
              return type?.t === 'String' ? type : string('Standard');
            },
          },
        ],
        // A queued test run on the org (what a release runs, and dlrs asserts on) has the session `<org>!ApexTestSession`; a synchronous run and anonymous Apex have a real token (checked only as `<org>!` and long: tests/Tst_UserInfoTheme).
        getSessionId: [{ params: [], returns: 'String', impl: (ctx) => string(`${ORGANIZATION_ID.slice(0, 15)}!${ctx.runningTest() ? 'ApexTestSession' : 'NAPEX_LOCAL_SESSION_TOKEN'}`) }],
        getOrganizationName: [
          {
            params: [],
            returns: 'String',
            impl: (ctx) => {
              for (const r of rowsNamed(ctx, 'Organization')) {
                const name = r.fields.get('name')?.value;
                if (name?.t === 'String') return name;
              }
              throw new NotImplementedError(`UserInfo.getOrganizationName, as the run has no Organization row`, ctx.loc);
            },
          },
        ],
        getName: [
          {
            params: [],
            returns: 'String',
            impl: (ctx) => {
              const first = text(userField(ctx, 'FirstName', 'getName'));
              return string(first ? `${first} ${text(userField(ctx, 'LastName', 'getName'))}` : text(userField(ctx, 'LastName', 'getName')));
            },
          },
        ],
      },
    });
  },
});
