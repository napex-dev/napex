# The scratch org

Aliases: the default variant is the pool of `packages/conformance/org/pool.json`; `sandbar-conformance-person` (person-accounts) and `sandbar-conformance-acr` (multi-account-contacts) are variants. To build, check or replace an org, grep that heading in `packages/conformance/org/README.md`.

The recorder deploys only a case's `classes/` folder. Flows go by `npm run -s flow -- deploy` ([flow-generator.md](flow-generator.md)). Other metadata goes in `packages/conformance/org/main/default/`:

1. Grant each new field in `permissionsets/Sb_Conformance.permissionset-meta.xml`.
2. Deploy only the new paths, to every org of the pool: `cd packages/conformance/org && sf project deploy start -o <alias> -d <path> -d <path>`. Other recordings share the orgs, so a deploy adds and never replaces. `--dry-run` tells whether the org accepts it.
3. Add a `delete` line for a new object to `org/clean.apex`, and one bullet to `org/README.md`.
