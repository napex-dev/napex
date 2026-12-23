# The product is called Napex, and the old name is not read

The product was developed as Sandbar. On npm that name belongs to an unrelated tool, a sandbox for AI agents, and `sandbar.dev`, `.run` and `.sh` are taken. The public repo and the first npm release make a name expensive to change, so it changed before both.

**Napex** (NAY-pex, "no-org Apex") is one word everywhere: the product is `Napex`, and the command, the npm package and the domain are `napex`, `napex` and `napex.dev`. On GitHub the name was taken, so the organization is `napex-dev`.

- **The old name is not read.** `.napexrc`, `NAPEX_*`, `napexSettings`, `napex-preview/` and the `napex` cache folders replace their predecessors, with no fallback. No release carried the old names, and a second name for each setting would have to be documented and tested for good. A project renames its `.sandbarrc` and `sandbar-preview/` once.
- **The check for a leftover `sandbar.json` is gone.** It guarded the setup that docs/adr/0029 ended, which no user of Napex has had.
- **Records and documents carry the new name**, including those written before it. The public repo starts without the old history, so the old name in them would point at nothing.
- **What an org recorded keeps the old name.** Conformance cases and their recordings hold it as test data (`'Sandbar Role'`), the conformance org's flows send to `sandbar-nobody@example.com`, and the scratch orgs have aliases such as `sandbar-conformance-sb`. A recording says what an org returned for that exact source (docs/adr/0001), so a case changes only when it is recorded again.

## Considered options

- **`sandbar-apex` as the package with `sandbar` as the command.** Rejected: a global install next to the other tool can clash, and searching for the name finds the other tool.
- **Reading both names for a while.** Rejected: there are no released users to carry over.
- **Renaming inside the recorded cases.** Rejected: it would edit recordings by hand, or cost a new recording of each case for no change in behaviour.
