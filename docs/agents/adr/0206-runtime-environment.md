# User, organization and platform values are fixed local stand-ins that follow the recorded org

## Context

The runtime does not know the real org user, organization or time, and a test can tell only some values apart.

## Decision

UserInfo, TimeZone, Url, Type, Version, Assert and System answer from the run settings and the user record inside runAs, and raise a gap for settings no recording covers (Gap `UserInfo.getDefaultCurrency() in a multi-currency org (no recording covers it)`).

## Consequences

Values such as fixed Ids and themes are deliberate and are not to be replaced by what a real org would likely answer.

## In the code

- `packages/apex/classes/src/system/system.ts`, `LOGGING_LEVELS`: The org's order (ordinal 0 first): the case core/031.
- `packages/apex/classes/src/system/system.ts`, `debug.params`: The log's level is DEBUG: FINE and below are dropped (case core/031).
- `packages/apex/classes/src/system/system.ts`, `compare`: assertEquals uses equals(), not `==`: Strings compare case-sensitively (conformance case core/020). Where either value is an Id, by its mark and not its declared type, the text beside it is read as an Id: 15 characters equal 18, a text that is no Id throws `Invalid id` from assertEquals unless the two texts are equal, from assertNotEquals only where they are equal (case types/262), and a value that is no text throws a TypeException (cases tests/Tst_NpspAssertEquals, types/252, 253). Lists compare their texts as written, and only assertEquals of a `List<Id>` with a `List<String>` refuses a text that is no Id; a Set of Ids beside a set of Strings is a TypeException in either order (case types/256).
- `packages/apex/classes/src/system/system.ts`, `actualValue`: The actual value as it is compared and printed: against an expected Double a Decimal is a Double, at the top level only (case tests/Tst_NpspAssertEquals).
- `packages/apex/classes/src/system/system.ts`, `notEqual`: A failing assertNotEquals reads as Assert.areNotEqual does (case tests/Tst_AssertMessages): the message first, then `Same value`.
- `packages/apex/classes/src/system/system.ts`, `bool`: Assert.isTrue(null) dereferences it (case assert/019).
- `packages/apex/classes/src/system/system.ts`, `assertMethods`: Assert (cases assert/*). A message goes before the detail for areEqual and areNotEqual, after it for the rest.
- `packages/apex/classes/src/system/system.ts`, `assertMethods.after`: The platform raises these, so a test's stack starts at "External entry point"; areEqual and areNotEqual do not (case tests/Tst_AssertMessages).
- `packages/apex/classes/src/system/system.ts`, `assertMethods.isInstanceOfType`: A null is an instance of no type (case tests/Tst_AssertMessages: isInstanceOfTypeNull).
- `packages/apex/classes/src/system/system.ts`, `accessLevelString`: How the org prints an AccessLevel (case objects/030): its statics, each printed once.
- `packages/apex/classes/src/system/system.ts`, `accessLevelString.copied`: A copy an async job holds prints in a form of its own and equals neither the original nor the statics (cases async/006, tests/Tst_StatefulBatchEquality).
- `packages/apex/classes/src/system/system.ts`, `systemClasses.register.levels`: AccessLevel.USER_MODE and SYSTEM_MODE: objects compared by identity (case objects/030).
- `packages/apex/values/src/dates/timezone.ts`, `SHORT_IDS`: Java's legacy short ids that case timezone/001 shows. The rest of them are gaps.
- `packages/apex/values/src/dates/timezone.ts`, `ianaKnown`: Java ids are exact: `europe/copenhagen` is not one. Each path segment starts with a capital.
- `packages/apex/values/src/dates/timezone.ts`, `zoneFor`: The zone for an id, as TimeZone.getTimeZone finds it: anything unknown is GMT (case timezone/002).
- `packages/apex/classes/src/system/type.ts`, `typeName`: As the org prints a Type: `List<Account>`, `Map<String,ANY>` for an Object argument (case ops/040).
- `packages/apex/classes/src/system/type.ts`, `register.statics.forName`: Case-insensitive; the result has the class's own spelling (ops/023). A null name is a NullPointerException (inherit/050); `forName(ns, name)` finds the class without a namespace, or one that is only written with its namespace (`namespaceRequired`: `eventbus.RetryableException`, cases exceptions/128, compile/125): the recorded org has no package, so any other namespace finds nothing, and `connectapi` is a Gap.
- `packages/apex/interpreter/src/types/typing.ts`, `isPrivateInner`: `Type.forName` does not find an inner class, interface or enum declared neither `public` nor `global`, `@TestVisible` or not, from inside its class or outside, in a test run or outside one, nor as a type argument (cases types/281, 282, tests/Tst_TypeForName, Tst_TypeForTestVisible).
- `packages/apex/classes/src/system/type.ts`, `statics.forName.impl`: A flow's type cannot be looked up by name, whether the flow exists or not (case types/044, 045).
- `packages/apex/classes/src/http/url.ts`, `UrlState.port`: The port as written: -1 when absent, null when it is not a number (`a.com:abc`).
- `packages/apex/classes/src/http/url.ts`, `parseUrl`: `new Url(spec)`: the errors are java.net.URL's `no protocol` and java.net.URI's index messages (case url/002).
- `packages/apex/classes/src/http/url.ts`, `buildUrl`: `new Url(protocol, host, port, file)`: only the protocols java.net.URL has handlers for (case url/002).
- `packages/apex/classes/src/http/url.ts`, `register.statics.getSalesforceBaseUrl`: Removed after 58 (a class at a later apiVersion does not compile it); below that it answers the org's host, https (case url/010).
- `packages/apex/classes/src/http/url.ts`, `getFileFieldURL.impl.id`: Every field the recordings name is refused; a real file field is a gap (case url/006).
- `packages/apex/classes/src/system/userinfo.ts`: UserInfo (cases userinfo/001, tests/Tst_RunAs). The running user and the organization have fixed local Ids: the org's own are not known to the runtime, and a test cannot tell them from any other (it compares them, assigns them, never prints them). Inside a `System.runAs` block the user is the block's; what the org says about a user (name, profile, locale...) comes from the user's record in the run's org. The user every run starts as has one when the schema's `records/User.json` lists the user that built the schema (`runningUser`); without it those getters are a gap (cases userinfo/006, 007).
- `packages/apex/classes/src/system/userinfo.ts`, `register.statics.getUserId`: These return a String in the org: a call of f(Id) and f(String) with one picks f(String) (case objects/100).
- `packages/apex/classes/src/system/userinfo.ts`, `register.statics.isCurrentUserLicensed`: userinfo/011: the org refuses every namespace but an installed package's, and a run has none installed.
- `packages/apex/classes/src/system/userinfo.ts`, `register.statics.getDefaultCurrency`: userinfo/012: the org's currency in a single-currency org (USD, or `--currency`). A multi-currency org answers the user's own setting: no recording (Gap `UserInfo.getDefaultCurrency() in a multi-currency org (no recording covers it)`).
- `packages/apex/classes/src/system/userinfo.ts`, `register.statics.isMultiCurrencyOrganization`: userinfo/009: false in the recorded org. A multi-currency org has no recording (the setting is one-way, with no variant), so true is a Gap (Gap `UserInfo.isMultiCurrencyOrganization() in a multi-currency org (no recording covers it)`).
- `packages/apex/classes/src/system/userinfo.ts`, `register.statics.getUiThemeDisplayed`: tests/Tst_UserInfoTheme: a test sees Theme3 and Standard for every user; the session Id is the org Id, "!" and a token.
- `packages/apex/classes/src/system/userinfo.ts`, `register.statics.getSessionId`: A queued test run on the org (what a release runs, and dlrs asserts on) has the session `<org>!ApexTestSession`; a synchronous run and anonymous Apex have a real token (checked only as `<org>!` and long: tests/Tst_UserInfoTheme).
- `packages/apex/classes/src/system/version.ts`, `compare`: The difference of two versions: major, then minor, then patch when both have one (cases version/003).
- `packages/apex/classes/src/system/version.ts`, `hash`: 17, then each component as `h * 37 + c`, then one more `* 37`: a version without a patch has one step fewer (cases version/003).
- `packages/apex/classes/src/system/version.ts`, `register.constructors.impl`: A null patch is out of range, not a NullPointerException (case version/002).
