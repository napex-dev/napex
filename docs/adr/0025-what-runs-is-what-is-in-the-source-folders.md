# What runs is what is in the source folders

Napex runs a definition that does something (Apex, a trigger, a flow, a validation rule, a duplicate rule) only when it is in one of the project's source folders. No command retrieves behaviour from an org as a side effect. A test that passes locally then passes on code the reader can see in the project, and the command line stays honest: a command that checks has no side effect, and a command that fetches says so in its name.

The line is **behaviour against data**. The org's schema (describes) and its setup records are facts about the org that a project's source cannot fully hold: standard objects and their fields are not in source (docs/adr/0008), and records such as Profiles and Users exist only in the org. They keep coming from the mirror, built by `napex org mock`. Where setup records are also in source (queues and groups, email templates, permission sets, custom metadata records), the source record replaces the mirror's of the same name, as a source field replaces the mirror's field.

**Missing behaviour is named, not run and not hidden.** The mirror holds the *names* of each object's active automation (flows, validation rules, duplicate rules) and no definitions. A save of a record whose object has active automation that is not in source prints one warning per run that names it. Without the warning a test passes locally because a flow or rule quietly did not run, and fails in the org (docs/adr/0022).

**Fetching is its own command.** Listing what the org has and source lacks is read-only. Retrieving it is a separate command (`napex org fetch-missing <dir>`) that writes the definitions into a folder the user names; the user adds that folder to `sources`. In CI, a pipeline fetches into a temporary folder and passes it as a source.

This restores ADR 0022's "automation comes from the project's source folders" and replaces the part of ADR 0024 that reads validation rule and duplicate rule definitions into the mirror. It also settles ADR 0022's open question: active automation Napex cannot run stops with a gap; automation that is not in source warns.

## Considered options

- **Definitions in the mirror, source replaces by name (ADR 0024).** Rejected: a run then depends on behaviour the reader cannot see in the project, and `org mock` retrieves behaviour as a side effect of building a schema.
- **`org mock` retrieves into a Napex-owned folder (`napex/flows/`).** Rejected: the mirror in all but name, with the same surprise.
- **Fetch as a flag on a check command (`check --fetch-missing`).** Rejected: a check must not write files.
- **Missing automation as a gap.** Rejected: every save of an object with any active flow would stop until the user fetches. The warning names it and lets the rest run.
- **Schema from source only.** Rejected for the reason in ADR 0008: standard objects and fields are not in source, so the describe would always be partial.

## Consequences

- A project that keeps only Apex in git runs no flows or rules until the user fetches them. The warning says which and names the command.
- The mirror format changes once more, to add the automation names; a mirror without them prints the rebuild warning ADR 0024 describes.
- Source records replacing mirror setup records is a later change; today setup records come from the mirror only (docs/adr/0019).
