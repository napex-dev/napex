# How we find what to build

The [list of features](https://napex.dev/features) says what Napex runs and what it does not. This is where the list comes from, and why something can be missing from it.

## Four sources

1. **Apex we have run ourselves.** Our own Salesforce projects show what everyday code needs.
2. **Open source projects.** We run their full test suites. A test that stops with `not implemented` names a feature to build. [Benchmarks](https://napex.dev/benchmarks) has the projects.
3. **The Apex Reference Guide.** Napex's classes and methods are compared with the ones Salesforce documents.
4. **Salesforce's Jest stubs for Lightning web components.** They name the base components and `lightning/*` modules. Napex's component preview is compared with them.

Before a feature is built, its behaviour is [recorded in a real org](how-napex-works.md#checked-against-a-real-org).

## What this misses

The list may not be complete. A feature that none of the four sources has shown us is not on it, and neither is an odd behaviour we have not met.

The score in [Compatibility](../reference/compatibility.md) has the same limit. It counts the behaviours we have recorded, not everything Salesforce does.

## Report a missing feature

[Open an issue](https://github.com/napex-dev/napex/issues/new?template=not-implemented.yml) with the name of the feature, or the `not implemented` message. To see what your own project needs, run [`napex gaps`](../reference/cli/gaps.md).
