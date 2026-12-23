# Source-first: the standard schema plus the project's source, no org mirror

A run needs no org and no setup. Napex finds `sfdx-project.json` by walking up from the working folder, reads its `packageDirectories` as the source folders, and builds the schema for the run from the **standard schema** with that source on top. The standard schema ships with Napex: the describe of every standard object and field, one per API version, recorded from a scratch org with as many features enabled as possible, committed compressed. It answers what ADR 0008 kept the mirror for (standard objects and fields are not in source) without reading the user's org. Setup is then: install, then `napex test`.

There is no org mirror. `napex org mock`, `napex.json` and the `napex/` folder go away; a leftover `napex.json` stops the run with one line naming the new setup. What the mirror read from the org now comes from the project or from flags:

- **Schema.** Standard schema plus source. A field whose definition differs between source and org cannot disagree any more: source is what gets deployed. A standard object the standard schema lacks is a Gap when reached (`check` does not report it: its source is already in the folder).
- **Automation.** Flows, validation rules and duplicate rules run from source only (ADR 0025 stands). The mirror's list of active automation names, and the warning built on it, go away.
- **Org settings** (ADR 0027) are flags, with the `default` org variant's values as defaults: `--currency`, `--locale`, `--timezone`, `--person-accounts`, `--enhanced-email` and the rest. A flag for a one-way feature (`--person-accounts`) also selects that variant's standard schema, so a setting proven from the describe is still never without its fields. The new duplicate rules of an org are opt-in with `--default-duplicate-rules`.
- **Setup records and the running user.** The default org's setup records (System Administrator, Standard User, the running user, the default Group) are built in; seed CSVs add more. Setup objects are visible to every test, other objects only with `SeeAllData=true`. The running user is chosen with `--user-name`, `--role`, `--assign-perms` and `--assign-psg`, replacing `--run-as`.
- **Type names.** A type name is valid when it is a platform type (built in) or in source. A class that exists only in the org is `Invalid type`, and `check` reports it missing.
- **Managed packages.** `napex package add <ns> --target-org <org> --output <file>` writes signatures to a path the user names; `--package <file>` loads them and `--fakes <dir>` loads Apex fakes (ADR 0007 stands).

Flags live in an optional `.napexrc`, one flag per line. The parse cache and test times move to `~/.cache/napex/<project>/`; nothing Napex writes is in the repo.

**Missing metadata is fetched by a flag on the check.** `napex check` reads only: missing objects, fields, classes, labels, custom permissions, flows and picklist values, and compile errors (it replaces `validate`). `napex check --fetch-missing [dir]` retrieves what is missing from an org into source, the default package directory unless a folder is named, so a fetched flow is source like any other. This reverses ADR 0025's choice of a separate `org fetch-missing` command: the flag names the write, and one command that finds what is missing and fetches it was worth more than the rule that a check never writes. `napex gaps` stays as the dry run: what a test would reach that Napex cannot run.

Conformance cases run against the standard schema of their variant plus the case's own objects, the same artifact users run against; the per-variant conformance mirrors go away.

This replaces docs/adr/0008 and docs/adr/0019, the mirror parts of docs/adr/0009 (type names from source and the platform, not the org's `types.json`), docs/adr/0025 (automation names in the mirror, fetching as its own command) and docs/adr/0027 (org settings read by the mirror).

## Considered options

- **Keep the org mirror, built by `org mock`, with source replacing it by name.** Rejected: every project needs an org before its first run, a run depends on a copy of the org the reader cannot see in the project, and source and mirror disagree silently (a field required in source and not in the org failed a real suite's methods with no hint why).
- **The mirror as an optional overlay on the standard schema.** Rejected: two schemas to reason about, and the overlay brings back the disagreement. Org facts that matter come as flags.
- **Schema from source only (ADR 0008's rejected option).** Still rejected: standard objects would always be partial. The standard schema answers it.
- **Org settings from `config/project-scratch-def.json`.** Rejected for flags: explicit, and the same on the command line and in `.napexrc`.
- **The standard schema downloaded on first run.** Rejected: CI and offline runs need it without a network.
- **The new org's duplicate rules on by default.** Rejected: many orgs switch them off, and a false failure on every Account insert would make a source run look broken.

## Consequences

- Org settings stop coming from the mirror: the settings reading of spec #73 moves to flags once #73 lands.
- Project configs move from `napex.json` to `.napexrc`.
- A project whose org has a class or object not in source now sees `Invalid type` or a missing-object report where the mirror used to answer. `check --fetch-missing` brings it into source.
- Fields hidden by field-level security, and the anonymous-Apex view of the building user, go with the mirror: an anonymous script sees every field, as a class does.
