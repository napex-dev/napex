# Releasing

For maintainers: the npm package, and how a version gets out.

## The package

`npm run build:package` packs `napex`, the one npm package ([docs/explanation/design/distribution.md](../explanation/design/distribution.md)), and prints the tarball's path. A new file that is read at run time and is not under a package's `src/` is listed in `scripts/build-package.mjs`.

`npm test` builds it and runs it outside the repo. To run the CLI tests against an install of your own, name its folder: `NAPEX_CLI=<folder>/node_modules/@napex/cli npx vitest run packages/cli/test`.

## A beta

Every night, `main` is published as a beta, such as `0.5.0-beta.13`, if more than documentation has changed: `npm install -g @napex/cli@beta`. To publish one now, run `gh workflow run release.yml -f beta=true`. Either way the checks of a release must pass first, Windows included. Nobody writes a version or notes for it. [release.yml](../../.github/workflows/release.yml) makes the version from the one in `package.json` and the number of its run.

## A release

Releases are made once a week, or sooner for an urgent fix. When `main` holds work that is not ready, an urgent fix goes on a branch `release/<version>` made from the last tag, and to `main` as well.

A release is one pushed version tag, which starts [release.yml](../../.github/workflows/release.yml).

1. Check that no open issue has the label `blocks-release`: `gh issue list --label blocks-release`.
2. In a pull request, set the new version with `npm version <version> --no-git-tag-version`. While the version is `0.x`, a breaking change raises the middle number (`0.1.3` to `0.2.0`), and anything else raises the last one.
   Write its notes in the same pull request: copy [TEMPLATE.md](../../.github/release-notes/TEMPLATE.md) to `v<version>.md` beside it. Every release follows that template.
   Bring the numbers and the Features page up to date: `npm run coverage`, `npm run benchmark -- <clones>`, `npm run demo -- <NPSP clone>`, the text in `website/src/lib/platform.ts`, and the NPSP seconds in `README.md`.
3. Merge it.
4. Tag the merged commit on `main` and push the tag: `git tag v<version> && git push origin v<version>`.

The workflow runs all checks, on Linux and on Windows, packs the package, installs it in an empty folder and tests that install. Only then does it publish that same tarball, through npm's [trusted publishing](https://docs.npmjs.com/trusted-publishers): no npm token is stored anywhere. A tag that does not match the version, or has no notes, stops it, and it publishes from `napex-dev/napex` only.

For a dry run, which does everything but publish, run the Release workflow by hand (Actions → Release → Run workflow, or `gh workflow run release.yml`) and leave `beta` off. With `--ref <branch>` it tests a branch on Windows and on every Node version.

Once the package is out, the workflow makes the GitHub release, with the tarball and the notes written for that version, and publishes napex.dev from the tag. A merge to `main` does not change the site.

### Setting up trusted publishing

This is done once. npm takes a trusted publisher only for a package that exists, so the first version is published by hand:

1. Run a dry run on the commit to be released, download its tarball (`gh run download <run-id> --name package`), and publish that file: `npm login`, then `npm publish ./napex-cli-<version>.tgz --access public`.
2. In the package's settings on npmjs.com, add a trusted publisher for GitHub Actions: organization `napex-dev`, repository `napex`, workflow filename `release.yml`, no environment. Under allowed actions, select `npm publish`: a new publisher is otherwise allowed only to stage a release. npm drops a publisher that has not published within 2 days of being added; add it again then.
3. Once a tag has published, set the package's publishing access to "Require two-factor authentication and disallow tokens".

The tag of the hand-published version can be pushed afterwards: the workflow leaves a version alone that npm already has from the same tarball.
