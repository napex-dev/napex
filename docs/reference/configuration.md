# Configuration

Napex works without a config file. When your org differs from a new scratch org, say so with a flag.

## `.napexrc`

Put the flags you always use in a `.napexrc` next to `sfdx-project.json`, one per line:

```
# .napexrc
--person-accounts
--enhanced-email=off
--locale da_DK
--timezone Europe/Copenhagen
--seed org-data
```

- It takes every flag on this page, and `--seed`, `--jobs`, `--heap`, `--timeout`, `--target-org` and `--allow-gaps`.
- A flag on the command line wins over the file.
- Your own defaults can go in `~/.napexrc`. The project's file wins over it.
- Paths are relative to the file. `NAPEX_NO_RC=1` ignores every file.

## Project flags

`test`, `run`, `preview`, `gaps`, `check` and `fake` take these.

### Your org

A switch is on when you name it. Add `=off` to turn it off.

| Flag | What it says |
| --- | --- |
| `--person-accounts` | Person Accounts is on |
| `--contacts-to-multiple-accounts` | A contact can belong to several accounts. Not together with `--person-accounts` |
| `--enhanced-email` | Enhanced Email. On by default |
| `--product-schedules` | Product schedules are on |
| `--lead-convert-requires-validation` | "Require Validation for Converted Leads". On by default. Off in your source's `LeadConfig` settings, a conversion of a Lead with triggers, validation rules, flows or workflow rules is a Gap; off as a flag, every save is |
| `--middle-names` | Contact, Lead and User have a `MiddleName` |
| `--name-suffixes` | Contact, Lead and User have a `Suffix` |
| `--default-duplicate-rules` | The duplicate rules a new org starts with |
| `--locale <da_DK>` | Default: `en_US` |
| `--timezone <Europe/Copenhagen>` | Default: `GMT` |
| `--key-prefix <Object__c>=<abc>` | The Id prefix your org gave an object. Repeatable |
| `--multi-currency` | Not supported yet: every save is a Gap |
| `--currency <DKK>` | Has no effect yet |

### The running user

Code runs as a System Administrator named `test-user@example.com`.

| Flag | What it sets |
| --- | --- |
| `--user-name <name>` | Username and email |
| `--role <name>` | Role |
| `--assign-perms <a,b>` | Permission sets |
| `--assign-psg <a,b>` | Permission set groups |

Roles and permission sets come from your source. `apexTestAccess` in `sfdx-project.json` assigns nothing, as for `sf apex run test`.

### Code and packages

| Flag | What it loads |
| --- | --- |
| `--source <namespace>=<folder>` | A library under a namespace, as a package installed for all users: every profile may read its custom fields, and edit those that are not formulas or roll-ups. Repeatable |
| `--source =<folder>` | More of your own metadata, from outside `packageDirectories` |
| `--package <file>` | A managed package's [signatures](../how-to/fake-a-managed-package.md). Repeatable |
| `--fakes <dir>` | Your fakes of package classes |

### What to leave out

Some automations stop every save that starts them: a flow with a step that Napex does not support, and the rules and processes in the table, which it does not run yet. When one does not matter to your tests, leave it out:

```
# .napexrc
--leave-out Flow:Notify_Warehouse
--leave-out "EscalationRule:Case.Late cases"
```

| Flag | What it leaves out |
| --- | --- |
| `--leave-out Flow:<name>` | A flow or a Process Builder process that a record or a platform event starts, by its API name |
| `--leave-out AssignmentRule:<Object>.<name>` | An assignment rule |
| `--leave-out AutoResponseRule:<Object>.<name>` | An auto-response rule |
| `--leave-out EscalationRule:<Object>.<name>` | An escalation rule |
| `--leave-out EntitlementProcess:<name>` | An entitlement process. A query of `SlaProcess` is still a Gap |

- Repeat the flag for each thing to leave out. The Gap names the one to copy.
- Nothing is left out by default.
- A save goes on as if the automation were not there, so a test can pass that fails in your org. [`napex test`](cli/test.md#what-it-prints) marks each test that would have started it, and `napex run` and `napex preview` warn.
- A flow that Apex or another flow calls still runs, since its caller needs its answer.

Repeatable flags add up across files. On the command line they replace what the files say.

## Seed data

`SeeAllData=true` tests, scripts and the preview can read existing records. Give them a folder of CSV files, as `sf data export` writes them:

```
org-data/
├── Account.csv
└── Contact.csv
```

```sh
napex run script.apex --seed org-data
```

- Headers are field API names.
- Rows without an `Id` get one.
- A wrong field or value stops the run and names the file and row.

### Record type Ids

Source does not say which Id your org gave a record type, so Napex makes one up. A test that holds your org's Id needs the row in `RecordType.csv`:

```sh
sf data query -q "SELECT Id, SobjectType, DeveloperName FROM RecordType" -r csv > org-data/RecordType.csv
```

A row whose `SobjectType` and `DeveloperName` name a record type of your project gives it that Id, in every test, with or without `SeeAllData`. Everything else about the record type comes from source. A row without an `Id` leaves the record type the Id Napex made up, and a second row for the same record type stops the run.

> [!WARNING]
> Seed data is usually real org data. Keep the folder **out of git**.

## Schema

Napex ships with Salesforce's standard objects and fields, for the `sourceApiVersion` in `sfdx-project.json`. Your own objects, fields, record types and custom metadata are added from your source.

Anything that exists only in your org is unknown to Napex. [`napex check`](cli/check.md) lists it.

## Cache

Napex remembers parsed files in `~/.cache/napex/`, never in your project. You can delete it at any time.

| Variable | What it does |
| --- | --- |
| `NAPEX_CACHE_DIR` | Moves the cache |
| `NAPEX_NO_CACHE=1` | Runs without it |
