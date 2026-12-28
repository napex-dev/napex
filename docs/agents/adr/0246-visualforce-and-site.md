# Visualforce, site and controller calls answer as they do with no page or site running

## Context

Napex renders no pages and hosts no sites, but tests construct controllers, pages and site calls.

## Decision

Each member returns or refuses what the org does outside a page or site, and anything unrecorded is a gap (Gaps `<member> in a component's call`, `Page.<name>: no recording of this page`).

## Consequences

Several members return null or a fixed URL on purpose, and they should not be turned into refusals or real rendering without a recording.

## In the code

- `packages/apex/classes/src/visualforce/site.ts`, `externalUserError`: The platform's refusal of a Site operation outside a site: the message is bracketed, the display messages are a list.
- `packages/apex/classes/src/visualforce/site.ts`, `externalUser`: Outside a site a test method is answered with null, not refused (tests/Tst_SiteOutsideSite).
- `packages/apex/classes/src/visualforce/site.ts`, `statics.createExternalUserAsync.impl`: An org with Experience Cloud (a site in source) answers null; one without refuses it. Both were recorded: the default scratch org refuses, a communities scratch org returns null.
- `packages/apex/classes/src/visualforce/site.ts`, `register.statics.createExternalUser`: A String account id that is no Id value ('' or text) is accepted too; the org refuses it the same way (site/104).
- `packages/apex/classes/src/visualforce/site.ts`, `register.statics.createPortalUser`: A String account id is accepted as for createExternalUser (the controller of a project may hold the account Id in a String).
- `packages/apex/classes/src/visualforce/site.ts`, `register.statics.getAdminEmail`: Outside a site the members that read the current site give null or an empty text (case site/105).
- `packages/apex/classes/src/visualforce/site.ts`, `register.statics.isValidUsername`: Any text is a valid user name outside a site; null is not.
- `packages/apex/classes/src/visualforce/site.ts`, `siteClasses.register`: Its constructor is not visible to user code: only the platform raises it.
- `packages/apex/classes/src/visualforce/standard-controller.ts`, `recordPage`: `/<id>`, the record's page; an unsaved record has none (the org throws a NullPointerException from view()).
- `packages/apex/classes/src/visualforce/standard-controller.ts`, `recordPage`: The 15-character form; view() redirects (case sobjects/182).
- `packages/apex/classes/src/visualforce/standard-controller.ts`, `register.instance.getId`: A String of the 15-character Id, not an Id (cases tests/Tst_StandardControllerIdLength, sobjects/182).
- `packages/apex/classes/src/visualforce/standard-controller.ts`, `register.instance.addFields`: The record came from the caller, not from the page's own query, so no field can be added to it.
- `packages/apex/classes/src/visualforce/standard-set-controller.ts`, `NO_FILTER`: The Id of the list view of a controller with none: every character 0 and the suffix AAA.
- `packages/apex/classes/src/visualforce/standard-set-controller.ts`, `listOf`: A list of the records, typed by the object they all are (the org lets `(List<Account>)` cast it), else List\<SObject>.
- `packages/apex/classes/src/visualforce/standard-set-controller.ts`, `paging`: Paging works on the rows as the database holds them: rows no query returned make the org refuse, an error it words from its own state, so it is a gap.
- `packages/apex/classes/src/visualforce/standard-set-controller.ts`, `register.instance.setPageSize`: A page size under 1 is 1; a new size starts again at the first page.
- `packages/apex/classes/src/visualforce/standard-set-controller.ts`, `register.instance.setPageNumber`: A page number outside 1 to the last page is the first page.
- `packages/apex/classes/src/visualforce/standard-set-controller.ts`, `register.instance.setSelected`: The selection may hold records outside the set; it replaces the earlier one and survives paging.
- `packages/apex/classes/src/visualforce/standard-set-controller.ts`, `register.instance.save`: Saves the changes made to the records; the org returns to the home page.
- `packages/apex/classes/src/visualforce/visualeditor.ts`, `visualEditorClasses.register`: The base class gives a label for a value by looking it up in the rows `getValues()` returns (null for none).
- `packages/apex/classes/src/visualforce/visualforce-action.ts`, `visualforceActionClasses.register.constructors`: An immediate expression `{!x}` is kept as the deferred `#{x}`.
- `packages/apex/classes/src/visualforce/visualforce-action.ts`, `register.instance.invoke`: Only the standard `List` action is recorded: outside a page it goes nowhere.
- `packages/apex/classes/src/visualforce/visualforce-components.ts`, `COLLECTED`: The attributes that hold a collection whatever single value they are given.
- `packages/apex/classes/src/visualforce/visualforce-components.ts`, `defineComponent`: An expression reads back as it was written, except an action's, which reads null.
- `packages/apex/classes/src/visualforce/visualforce-components.ts`, `defineComponent.build`: The org reports no line for it.
- `packages/apex/classes/src/visualforce/visualforce-components.ts`, `defineComponent`: `Component.X` and `Component.c.X` are one type, and an attribute's `default` does not apply to a component built in Apex (case tests/Tst_VfOtherComponents).
- `packages/apex/classes/src/visualforce/visualforce-components.ts`, `defineInterview`: A flow name no flow has is kept, so is an empty one; only null is refused (case tests/Tst_VfOtherComponents).
- `packages/apex/classes/src/system/exceptions.ts`, `untraced`: The org's stack trace of a caught VisualforceException leaves out the frame that raised it, recorded at one depth only, so getStackTraceString() is a gap.
- `packages/apex/classes/src/visualforce/visualforce-components.ts`, `visualforceComponentsOf`: A factory, as the project's components are part of it; so it is not one of `builtInClasses`.
- `packages/apex/classes/src/visualforce/visualforce.ts`, `PageState.initial`: The parameters of the URL as written, to tell whether getParameters() was changed.
- `packages/apex/classes/src/visualforce/visualforce.ts`, `PAGES`: The pages a recording shows: `Page.Sb_Page` is the lowercase `/apex/sb_page`; `ChangePassword` and `ForgotPasswordConfirm` ship with Experience Cloud (communities/100).
- `packages/apex/classes/src/visualforce/visualforce.ts`, `platformNull`: A null constructor argument: the platform refuses before any Apex frame, so a test result names only the external entry point.
- `packages/apex/classes/src/visualforce/visualforce.ts`, `ParameterStore`: Parameter names compare ignoring case and keep their first spelling (case tests/Tst_PageParameterCase).
- `packages/apex/classes/src/visualforce/visualforce.ts`, `urlOf`: The URL as written while the parameters are as written. Once the parameters are fetched it is rebuilt after the path with the names sorted and spaces as `+` (case visualforce/100).
- `packages/apex/classes/src/visualforce/visualforce.ts`, `visualforceClasses.register.staticLookup`: A page of the project's own source is the same `/apex/<name>`; only a page that is in neither is a gap.
- `packages/apex/classes/src/visualforce/visualforce.ts`, `visualforceClasses.register.constructors`: tests/Tst_ApexPagesMessageDetail: the detail is the summary when none is given; a null severity or summary is an NPE naming the argument.
- `packages/apex/classes/src/visualforce/visualforce.ts`, `register.statics.addMessage`: Outside a test the messages belong to a page (visualforce/101).
- `packages/apex/classes/src/visualforce/visualforce.ts`, `register.statics.addMessages`: tests/Tst_ApexPagesAddMessages: an ERROR message of the exception's message ("Script-thrown exception" when it has none); a DmlException gives one per distinct DML message.
- `packages/apex/classes/src/visualforce/visualforce.ts`, `SortedStore`: The maps of `getHeaders()` and `getCookies()` are walked in the order of their keys, whatever their casing, not in the order of the puts (cases visualforce/107, 109). Their `clone()` is an ordinary case-sensitive map that takes nulls (cases visualforce/103, 108).
- `packages/apex/classes/src/visualforce/cookie.ts`, `construct`: The refusal of a SameSite value names "Secure" where "Strict" is meant: the org's own text (case visualforce/102).
