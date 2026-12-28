# A release is one pushed version tag

## Context

Until version 0.4.0, development happened in a private repository and the public one received the files of a release, not its history. Every public pull request had to be brought over by hand, and issues lived in two places.

## Decision

Development, issues and releases are in one public repository. `main` is the newest code, and a pushed version tag publishes it. The history of the private repository was not brought over: that repository is archived. Publishing leaves an already published identical tarball alone.

## Consequences

Work in progress is public. A branch that starts from the private history must not be pushed here, since that would publish all of it.

## In the code

- `scripts/publish-package.mjs`: Publishes a packed package as it is: `node scripts/publish-package.mjs <tarball>`. A version that npm already has from the same tarball is left alone, so a first version published by hand does not fail the run of its tag.
- `scripts/publish-package.mjs`, `inFolder`: npm and tar are given the file from its own folder: a Windows path would need quoting for the one and confuses the other.
