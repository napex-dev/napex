# The npm package is `@napex/cli`

npm refused the first publish of `napex`: its check against look-alike names finds it too close to `tape` and `katex`. The check does not apply to a name in an organization's scope, so the package is published as `@napex/cli`, from the npm organization `napex`. This replaces the package name in docs/adr/0057 and 0058. Everything else in them stands: it is still the only package published, and the product and the command are still `napex`.

- **The published name is that of the workspace package it is built from.** The other `@napex/*` packages stay private and bundled.
- **`npx napex` works only where Napex is installed.** Elsewhere npx looks for a package called `napex`, so the documentation writes `npx @napex/cli` for a run without an install.

## Considered options

- **`napex-cli`.** Rejected: the same check applies to it, and the scope also keeps the name of any later package free.
- **`@napex-dev/napex`, after the GitHub organization.** Rejected: `napex` was free as an npm organization, and it is the scope the code already uses.
- **Asking npm to allow `napex`.** Rejected: the answer is uncertain, and the first release would wait for it.
