# A project opens from sfdx-project.json and layered flags without writing into the project

## Context

Flags come from user, home and project rc files and the command line. Source cannot say the org's domain or some org features.

## Decision

Later layers replace earlier values, repeatable flags accumulate, and NAPEX_NO_RC skips the files. Missing facts get a default, a flag or a Gap, and the parse cache lives in the user cache folder.

## Consequences

The project's own namespace and a library's bare names must keep resolving, with the project's own object first.

## In the code

- `packages/project/src/open/open.ts`, `DEFAULT_RULES`: The duplicate rules and matching rules a new org starts with, as source retrieved from a scratch org; loaded first, under the project's own.
- `packages/project/src/open/open.ts`, `ProjectFlags.variant`: The org variant whose standard schema the run reads (docs/explanation/design/project.md); `default` when not named. Internal: no command line or .napexrc flag sets it, the setting flags choose the variant.
- `packages/project/src/open/org-shape.ts`, `withNameParts`: Name settings (middle names, name suffixes) give Contact, Lead and User their `MiddleName` and `Suffix`. An org turns them on in its settings, which a new org does not and source of an app seldom holds, so a flag says it.
- `packages/project/src/open/open.ts`, `OpenedProject.missingStandard`: The standard objects the source customizes that the standard schema lacks: reaching their fields is a Gap.
- `packages/project/src/open/open.ts`, `openProject`: NAPEX_NO_CACHE=1 parses everything afresh; the cache lives in the user cache folder, not the project.
- `packages/project/src/open/rc.ts`, `FlagSpec.bare`: The flag may stand alone (`--person-accounts`) or take its value after `=` (`--enhanced-email=off`); it never takes the next word.
- `packages/project/src/open/rc.ts`, `sourceOf`: `namespace=folder` as a source folder; `=folder` is a folder of the project's own classes, with no namespace.
- `packages/project/src/open/rc.ts`, `resolveFlags`: The flags of a run: user config folder, then home folder, then the project, then the command line. A flag a later layer names replaces the earlier layers' value; a repeatable flag (`--source`, `--package`) adds the values of every file, until the command line names it, whose values replace them all. A flag in a file the command does not take is ignored; on the command line it is an error (FlagError). NAPEX_NO_RC skips the files. `project` holds the project flags; `own` the values the files gave the command's own flags (`opts.own`), which the command line is read for separately.
- `packages/project/src/open/rc.ts`, `splitEquals`: `--flag=value` as the flag and its value; an argument without `=` has no value. Only a flag is split: `--source ns=folder` keeps its value.
- `packages/project/src/open/schema.ts`, `DEFAULT_ORG_DOMAIN`: The domain `Url.getOrgDomainUrl()` answers when the project names none: an org's own is unknowable from source.
- `packages/project/src/open/schema.ts`, `projectSchema.ns`: A library's own code names its History and Share objects bare (`Log__Share`), as it does its custom objects.
- `packages/project/src/open/schema.ts`, `projectSchema`: The project's own namespace: its objects are named bare, and its code may write `own__Name__c` too.
- `packages/project/src/open/sfdx-project.ts`, `readSfdxProject`: A backslash in a package directory's path is a slash on every system, since a project written on Windows is opened on macOS and Linux too. `slashed` replaces only the separator of the system it runs on, so it leaves the backslash there.
