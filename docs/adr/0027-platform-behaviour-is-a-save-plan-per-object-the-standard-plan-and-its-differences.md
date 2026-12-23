# Platform behaviour is a save plan per object: the standard plan and its differences

What Salesforce's own application layer does on a save (filling fields, refusing rows, creating and changing other records) is modelled as a **save plan** per object and verb. The order-of-execution module exports its phases as plain functions with names from one closed list (system validation, before triggers, save checks, the write, after triggers, the parent save, and the rest as they are built). Each phase runs what the saved object has at that point (its Apex triggers, its flows, its save checks); nothing is registered per phase. The **standard plan** is every phase in the documented order; every object without platform behaviour runs it. An object with platform behaviour declares its plan as the standard plan and its differences: a phase added before or after a named phase, phases left out, or only the named phases. The plans of one object family live in one file of the **platform layer**, and a new behaviour is an edit to that file, never to the save.

```
ContentVersion.insert = standardInsert
  .before('beforeTriggers', fillAndRefuse)
  .after('write', createContentDocument)
personContact.insert  = standardInsert.without('beforeTriggers', 'afterTriggers')
```

The plan is chosen at the save entry, which every caller reaches: the DML statement, `Database` methods, `EventBus.publish`, flows, `StandardController`, and records the platform layer itself creates. It is not chosen in the interpreter, which would miss flows.

A record the platform creates is saved through a plan of its own, not the standard plan. Salesforce runs a different selection of phases for each: an AccountContactRelation created from a Contact runs its validation rules, the insert and its triggers right after the contact's save; a person contact skips Contact triggers; a default OpportunityLineItemSchedule skips validation rules and triggers. Firing triggers does not mean a full save. Each plan names the **plan probe** recording that pinned it; a plan without one is a Gap. A change the platform makes to a parent (an OpportunityLineItem adding to `Opportunity.Amount`) goes through the parent save (docs/adr/0024). A platform event's plan is one more plan: its write goes to the event bus.

This follows the shape Salesforce documents: one order of execution for every object, and per-object exceptions ("operations that don't invoke triggers", the AccountContactRelation and OpportunityLineItemSchedule notes in the object reference).

What the platform does depends on **org settings**: Person Accounts, Enhanced Email, Contacts to Multiple Accounts, product schedules and more. The mirror reads them, and a plan receives them as one typed value. A setting the mirror did not read, or a value no recording covers, is a Gap naming the setting; the default org's behaviour is never assumed.

A difference names the org setting it needs (`.after('write', createPersonContact, { when: 'personAccounts' })`) and the fields it touches. Without the setting the difference is not applied: an org without Person Accounts runs the standard plan for Account. Settings that come with fields of their own (Person Accounts, multi-currency) are proven from the describe (`Account.IsPersonAccount` exists or not), so a whole Account proves them and a project cannot override them: the override would contradict the fields. Where the describe cannot prove them (a partial Account, as a mirror built from source has) they are unread, and a project may state them in `napex.json` `settings`; the Gap for an unread setting names that override. Settings that can be switched may always be overridden. A mirror whose settings contradict its describe refuses to load.

A plan is per object and verb, never per row. One insert can mix business and person accounts, and the Account triggers see both in one batch; a difference picks its own rows (a person account's) and passes the others through. Recordings come from **org variants**: a scratch-def per variant in the repo, the case naming its variant in a `// variant:` header (`default` without one), and the recorder refusing an org whose settings do not match. Settings that can be switched are deployed by the recorder in the default org; one-way features (Person Accounts, multi-currency) get a scratch org of their own. This amends docs/adr/0001: the oracle is a set of scratch orgs, not one.

What the platform fills alike on every object from the describe (audit fields, owner, checkbox and picklist defaults, decimal places) stays in the org store as system fields. Values one object gets (`EmailMessage.Status`, `User.CommunityNickname`, `EmailTemplate.TemplateStyle`) are filled by that object's plan before the required check; the exemption list `FILLED_BY_THE_ORG` goes away, and the store keeps no per-object declarations.

Each platform layer file opens with a table: behaviour, phase, org setting, conformance case, and the documentation page it was checked against. Documentation is where to look, not evidence: a behaviour is built from a recording.

## Considered options

- **System triggers and handler sources registered per object at a phase (the first draft of spec #54).** A global engine: a behaviour's place is spread over a registry, and "saved in full or only written" is a binary the org does not have.
- **Two fixed call points in the save (system validation and the write).** Behaviour at any other place in the order needs a new call point in the save, and records the platform creates need a second mechanism to choose their phases. Plans are one mechanism for both.
- **One platform step, run first.** Case dml/100 shows a before trigger sees no ContentDocumentId and an after trigger sees one: the ContentDocument is made at the write.
- **A full override per object, each writing its own save.** Every override repeats the order and drifts when a phase is added (flows, #52). Salesforce documents differences from one order, not separate saves.
- **The substitution in the interpreter at the DML statement.** Flows, `Database` methods and platform-created records would miss it or need a second copy.
- **System fields declared per object in the store.** Splits one object's platform behaviour between the store and the platform layer.
- **Settings declared by hand in the project.** They drift from the org; the mirror already reads the schema.
- **A plan per row kind (a person plan and a business plan for Account).** Splitting one insert into two saves would run Account triggers twice, where the org runs them once over both kinds.

## Consequences

- A plan inherits every phase later added to the standard plan. A test lists the plans whose plan probe was recorded before a phase was added, so that they are recorded again and a person contact does not silently start running flows.
- Renaming or removing a phase breaks the plans that name it at typecheck, because phase names are a closed list.
- A test builds every plan under each org variant's settings and checks that every field the applied differences touch is in that variant's mirror. A difference that touches `PersonContactId` without needing `personAccounts` fails it before any case is recorded. Cases of the `default` variant, run against a mirror without person fields, catch what the test misses.
- The conformance org gains a committed scratch-def; the settings the existing recordings were made under are written down as `default`.
- `packages/conformance/org/variant-source/<variant>/` is source only that variant's org can deploy, for objects that exist only in that variant (the validation rule on AccountContactRelation); `main/` cannot hold it because it deploys to orgs without the object.
- A mirror built before org settings are read has every setting unread, so a behaviour that reads one is a Gap until `napex org mock` runs again.
- Spec #54 builds the order of execution, its phases and the standard plan; spec #73 builds the plans and the platform layer.
