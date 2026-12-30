# UI API cases

`npm run -s napex -- conformance new uiapi <slug>` writes the stub.

```json
{
  "about": "what the case shows",
  "variant": "person-accounts",
  "records": {
    "account": { "apiName": "Account", "fields": { "Name": "Sb" } },
    "contact": { "apiName": "Contact", "fields": { "LastName": "Sb", "AccountId": "@account" } }
  },
  "user": { "profile": "Standard Platform User", "permissionSets": ["Sb_Sharing"] },
  "request": { "adapter": "lightning/uiRecordApi.getRecord", "args": { "recordId": "@contact", "fields": ["Contact.Name"] } }
}
```

- `request` is what a component's adapter is configured with (the preview's `UiCall`). The org is asked through the REST resource in `packages/conformance/src/uiapi/uiapi-route.ts`; an adapter or argument it lacks is added there.
- `records` are made in this order, in the org by REST and in the preview by `createRecord`, and deleted after the run. `@<name>` stands for a record's Id, `@runningUser` and `@caseUser` for a user's. Leave out `variant` and `records` when not needed.
- `user` asks as a user of that profile and those permission sets; without it the recording user asks. The recorder makes the org user once and keeps it. A scratch org has one free `Salesforce` licence and three `Salesforce Platform` licences, so reuse a choice.
- Ids, the two users' names, the etags and the times the save itself sets are masked. Everything else, the status included, is compared.
- A case that does not match goes in `known-gaps.json` with an issue: `"<area>/<file>": "fail"`, `"not-implemented: <feature>"` or `"crashed"`.

A record field written `"@recordType:Sb_RtPick__c.Sb_RtFirst"` (object and record type name) is replaced by that record type's Id, in the org and in the preview.
