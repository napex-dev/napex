<!--
The standard for the notes of every release. Copy this file to `v<version>.md` in this folder, fill it in and delete this comment.

- Write for someone who runs Napex, not for someone who builds it: name what they can call or see, never a pull request, a branch or an internal part.
- Open with two short sentences, and what most people will notice first. The changelog on napex.dev shows only what stands above the first heading.
- One line for each change. Put it under the first heading that fits, and leave out a heading with nothing under it.
- Compare with the last version npm has.
- Take the numbers from `npm run coverage`.
- Before a known issue is carried over, check that it is still there.

To release:
1. No open issue has the label `blocks-release`.
2. In one pull request: `npm version <version> --no-git-tag-version` (a breaking change raises the middle number), these notes, `npm run coverage`, `npm run benchmark -- <clones>`, `npm run demo -- <NPSP clone>`, the text in `website/src/lib/platform.ts` and the NPSP seconds in `README.md`.
3. Merge it, then tag that commit on `main`: `git tag v<version> && git push origin v<version>`. `release.yml` tests, publishes to npm and updates the website.
A dry run is `gh workflow run release.yml`; a beta is the same with `-f beta=true`.
-->
Napex <version> <the one or two things most people will notice>. <pass> of <cases> recorded org behaviours now match.

## Breaking changes

Code and tests that passed in <last version> can now fail, as they do in an org:

- **<What is refused or differs.>** <Which code meets it, with the org's message where there is one.>

## Added

**<Area, such as Flows, Async and events, Apex classes, SOQL>**
- <What runs now>

## Changed

- <What works differently, and does not make a passing test fail>

## Fixed

**<Area, such as Language, Projects, Data>**
- <What was wrong>

## Known issues

- <A wrong answer that gives no `not implemented` message>
- The [compatibility page](https://napex.dev/reference/compatibility) lists every recorded behaviour that does not match yet.

## Upgrade

```sh
npm install -g @napex/cli@<version>
```

Then run `napex check` to see compile errors that <last version> did not report. [Search the Features page](https://napex.dev/features) for what runs.

**Full Changelog**: https://github.com/napex-dev/napex/compare/v<last version>...v<version>
