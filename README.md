<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg">
  <img src="docs/assets/logo.svg" alt="Napex" width="280">
</picture>

<h3>Run Apex tests on your own machine. No org. No deploy.</h3>

<p>
  <a href="https://www.npmjs.com/package/@napex/cli"><img alt="npm" src="https://img.shields.io/npm/v/@napex/cli?style=flat-square&color=14150F"></a>
  <a href="https://github.com/napex-dev/napex/actions/workflows/ci.yml?query=branch%3Amain"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/napex-dev/napex/ci.yml?branch=main&style=flat-square&label=CI"></a>
  <a href="https://napex.dev/reference/compatibility"><img alt="Conformance: 2610 of 2797 cases" src="https://img.shields.io/badge/conformance-2610%20%2F%202797-25744A?style=flat-square"></a>
  <a href="LICENSE"><img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-77786F?style=flat-square"></a>
</p>

<p>
  <a href="https://napex.dev/tutorials/getting-started"><b>Docs</b></a> ·
  <a href="https://napex.dev/features"><b>Features</b></a> ·
  <a href="https://napex.dev/benchmarks"><b>Benchmarks</b></a>
</p>

<img src=".github/assets/demo.svg" alt="napex test --all --verbose: all 3,999 tests of NPSP pass in 12 seconds" width="860">

<sub>The test suite of <a href="https://github.com/SalesforceFoundation/NPSP">NPSP</a> on a MacBook Pro, at real speed.</sub>

</div>

## Get started

You need Node.js 24. From inside your Salesforce project:

```sh
npm install -g @napex/cli
napex test --all
```

Want what was merged today? `npm install -g @napex/cli@beta` installs the newest build of `main`.

## What it does

- **[Tests](https://napex.dev/reference/cli/test)**, with SOQL, DML, triggers and flows in memory.
- **[Live preview](https://napex.dev/how-to/preview-a-component)** of Lightning web components, calling your real Apex.
- **[Checks](https://napex.dev/reference/cli/check)** for compile errors and missing metadata.
- **[TDD for agents](https://napex.dev/how-to/tdd-with-an-agent)**: a failing test comes back in 0.3 seconds.

Napex behaves as recordings from a real org say. What it [cannot run yet](https://napex.dev/reference/compatibility#not-built-yet) stops with `not implemented`. It is pre-alpha: run your tests in an org before you release.

## Contributing

Agents welcome. [CONTRIBUTING.md](CONTRIBUTING.md) has a prompt to start with.

## License

[Apache-2.0](LICENSE). [`packages/formula`](packages/formula/VENDORED.md) is a vendored copy of `sf-formula-parser`, under MIT.

<sub>Salesforce and Apex are trademarks of Salesforce, Inc. Napex is an independent project, not affiliated with or endorsed by Salesforce.</sub>
