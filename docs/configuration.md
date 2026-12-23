# Configuration

Napex needs no config file. It opens the Salesforce project around the working folder (the closest `sfdx-project.json` above it), reads its `packageDirectories` as source, and puts that source on the **standard schema**. What differs about your org is a flag, on the command line or in a `.napexrc`. Napex writes nothing into your repository.

```
my-project/
├── sfdx-project.json           found by walking up from the working folder
├── force-app/                  your source, read as-is
├── .napexrc                  optional: flags for every run
└── org-data/                   optional: seed CSVs, outside source
```

## The standard schema

The standard schema is the describe of every standard object and field Salesforce ships, recorded from a scratch org with as many features enabled as possible, for one API version, and committed with Napex. It holds no customer metadata. A run uses the version in `sourceApiVersion` of `sfdx-project.json`, or the closest it has (it says so when it differs).

The schema of a run is that, with your source on top: custom objects, custom fields, picklist values, record types, global value sets and custom metadata records. A field your source defines wins over the standard schema's. A type name is valid when it is a platform type, an SObject of the schema, or a class in your source; a class that exists only in the org is `Invalid type`, and [`napex check`](cli.md#check) lists it as missing.

Three variants of the standard schema exist, for features that cannot be switched off once on: `default`, `person-accounts` and `multi-account-contacts`. `--person-accounts` and `--contacts-to-multiple-accounts` pick theirs; there is no flag to name a variant.

## `.napexrc`

One flag per line, as on the command line, with a space or `=` before the value. A line that does not start with `-` (a blank line, a `#` comment) is ignored.

```
# .napexrc
--person-accounts
--enhanced-email=off
--locale da_DK
--timezone Europe/Copenhagen
--source btcdev=libs/async-lib
--package napex-packages/Nebula.signatures.json
--fakes napex-fakes
```

Files are read from these places, in this order:

1. `$XDG_CONFIG_HOME/napex/.napexrc` (by default `~/.config/napex/.napexrc`)
2. `~/.napexrc`
3. `.napexrc` at the project root, the folder of `sfdx-project.json`
4. The command line

A scalar flag (`--locale`, `--fakes`, the settings) takes the value of the last place that names it. A repeatable flag (`--source`, `--package`) adds up: it takes the values of every file, earlier files first. A repeatable flag on the command line replaces all the file values of that flag, and only of that flag. A relative path in a file is relative to the folder of that file; on the command line it is relative to the working folder. `NAPEX_NO_RC=1` reads no file, for a run with defaults only.

The [project flags](cli.md#project-flags) go in the file, and so do four flags of single commands, for the commands that take them: `--seed`, `--jobs`, `--target-org` (a relative `--seed` is relative to its file; the command line wins) and the switch [`--allow-gaps`](cli.md#--allow-gaps), which stands on a line of its own and makes a Gap no longer fail `napex test`. Like every [switch](cli.md#project-flags) it takes `=on` or `=off`, so `--allow-gaps=off` in the project's file overrides one in your home folder, and on the command line overrides both. The other flags of a command (`--all`, `--json`, `--fetch-missing`...) are asked for per run and are not read from a file. A flag a command does not take is ignored in a file and a usage error on the command line.

## Org settings

Some saves depend on an org setting (Person Accounts, Enhanced Email, product schedules; [ADR 0027](adr/0027-platform-behaviour-is-a-save-plan-per-object-the-standard-plan-and-its-differences.md)). Each is a flag: bare or `=on` turns it on, `=off` turns it off. Without a flag a setting has the value of the default variant of the standard schema: a fresh scratch org, with Enhanced Email on and the rest off.

| Flag | Meaning |
| --- | --- |
| `--person-accounts` | Person Accounts is enabled. Loads the `person-accounts` standard schema, with Business and Person Account record types |
| `--contacts-to-multiple-accounts` | Contacts can relate to multiple accounts. Loads the `multi-account-contacts` schema |
| `--enhanced-email` | Enhanced Email is enabled. `=off` for an org without it |
| `--product-schedules` | Product quantity or revenue schedules are enabled |
| `--multi-currency` | Multi-currency is enabled. No variant has it yet: `--multi-currency` on opens the project, and every save is a Gap naming `multiCurrency = true` (no recording covers it); `=off` is the schema's value |

`--person-accounts` and `--contacts-to-multiple-accounts` together are refused: no variant has both. A setting that no variant has and a standard schema cannot switch (`--multi-currency`) is not guessed: the project opens on the default schema, and a save is a Gap naming the setting and its value.

`--locale` and `--timezone` set the defaults of the org and of the running user (the `User` and `Organization` rows, `UserInfo`, formulas). Without them the user has the locale `en_US` and the time zone `GMT`.

`--currency <ISO code>` is accepted and kept, but nothing reads it yet: the platform behaviour that depends on an org's currency (`UserInfo.getDefaultCurrency()`, `CurrencyIsoCode` defaults) has no recording, and a multi-currency org is a Gap (`--multi-currency`). It is documented as a no-op until a recording exists, so a `.napexrc` can already carry it.

`--middle-names` states that the org has middle names turned on: Contact, Lead and User then have a `MiddleName` field.

`--default-duplicate-rules` adds the duplicate rules a new org starts with, for Account, Contact and Lead, under your own rules. They are off by default, because many orgs switch them off. Their standard matching rules use fuzzy matching, which Napex does not model yet: a save that needs one stops with a Gap naming the matching rule.

## The running user and setup records

There is one `Organization` row: the Id `UserInfo.getOrganizationId()` returns, `IsSandbox = true`, `OrganizationType = 'Developer Edition'` (the scratch org the recordings come from), and the locale and time zone of `--locale` and `--timezone` (`en_US` and `GMT` without them).

Setup objects (profiles, permission sets, permission set groups, groups, queues, roles, record types, email templates and the running user) are built from the standard setup records that ship with Napex (the standard profiles of a new org, its task statuses and priorities, the default group), plus the `*.profile-meta.xml`, `*.permissionset-meta.xml`, `*.permissionsetgroup-meta.xml`, `*.group-meta.xml`, `*.queue-meta.xml`, `*.role-meta.xml` and email template files in your source, and your source's record types. Every test sees them. Other objects are visible only to `SeeAllData=true` tests and anonymous scripts, and only from [seed data](#seed-data).

The code runs as a System Administrator named `test-user@example.com`. Change that with:

| Flag | Meaning |
| --- | --- |
| `--user-name <name>` | The username (and email) of the running user |
| `--role <name>` | A role, by developer name, from a `*.role-meta.xml` in source |
| `--assign-perms <a,b>` | Permission sets to assign, by name, from source. Comma-separated or repeated. Without it, `apexTestAccess.permissionSets` of sfdx-project.json is assigned (a name the source lacks is skipped). A System Administrator needs field permissions for custom fields in user mode (docs/adr/0036) |
| `--assign-psg <a,b>` | Permission set groups to assign, by developer name, from source |

A role or permission set that is not in source stops the run with a message naming the missing file.

## Managed packages

`napex package add <Namespace> --target-org <org> --output <file>` writes a package's signatures to a file you name. Load it with `--package <file>`; its methods then return `null`. `--fakes <dir>` loads your Apex fakes from `<dir>/<Namespace>/<Class>.cls`. Both are project flags, so they belong in `.napexrc`. [Managed packages](managed-packages.md) has the workflow.

## Seed data

Tests with `@IsTest(SeeAllData=true)` and anonymous scripts read the org's existing records. Napex has no copy of them, but you can provide one: a folder of `<SObject>.csv` files, as `sf data export` or Data Loader writes them.

```
org-data/
├── Account.csv
└── Contact.csv
```

- Pass the folder with `--seed <dir>` to `run` and `test`. It may also stand in a `.napexrc` (`--seed org-data`, relative to the file).
- Headers are field API names, in any case. Napex checks every file against the schema of the run before any code runs, so a bad file fails with its file, row and field.
- Rows keep their `Id` if they have one. Rows without one get a fresh Id.
- Only `SeeAllData=true` tests and anonymous scripts see seed data, as in the org. Each test method starts from a fresh copy. Seeded rows of setup objects are visible to every test.

> [!WARNING]
> Seed data is usually real org data. Keep the folder **out of git**.

[ADR 0014](adr/0014-seed-data-from-csv-files.md) has the full rules.

## Caches

Napex remembers parsed files and test times between runs, in the user cache folder, never in the project: `~/.cache/napex/<project folder>-<hash>/`, one folder per project. `NAPEX_CACHE_DIR` moves the root. `NAPEX_NO_CACHE=1` parses everything afresh. `napex cache clear` empties the cache of the project around the working folder. Delete the whole folder at any time; it is rebuilt.

## Keeping it current

| When | Run |
| --- | --- |
| Your Apex or metadata changes | Nothing. Source is read on every run, and the parse cache notices changed files |
| Your source uses metadata it does not have | `napex check`, then `napex check --fetch-missing --target-org <alias>` |
| A managed package is upgraded | `napex package add <Namespace> --target-org <alias> --output <file>` |
| Napex ships a standard schema for a newer API version | Nothing. Update Napex |
