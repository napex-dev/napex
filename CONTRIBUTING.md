# Contributing

Point your agent at this repository. `CLAUDE.md` tells it where code goes, and `docs/agents/recipes.md` has the steps for each kind of change.

## Build something Napex lacks

Napex's output is the backlog. When it prints `not implemented: <feature>`, give your agent this:

```text
Clone https://github.com/napex-dev/napex and read CLAUDE.md.
Napex stops with "not implemented: <feature>". Build it by the recipe in
docs/agents/recipes.md, then open a pull request.
```

No agent or no scratch org? [Open an issue](https://github.com/napex-dev/napex/issues/new/choose) with the message.

## Set up

You need Node.js 24 or newer. New behaviour also needs the Salesforce CLI and a scratch org, to record what the org does; without one it can only raise a Gap.

```sh
git clone https://github.com/napex-dev/napex.git
cd napex
npm install
npm test
```

`bin/napex` runs your clone. The website is in `website/`: `npm run docs`.

## Before you open a pull request

```sh
npm run typecheck
npm test
npm run check:structure
npm run check:comments
npm run check:hidden
npm run check:exports
npm run check:paths
npm run check:conformance
```

- One concern per pull request.
- New behaviour comes with a recording from a real org, or raises a Gap ([coding standards](CODING_STANDARDS.md)). Never change a recording to match Napex.
- **No code, names or data from a customer's org.**

[Architecture](docs/agents/architecture.md) · [Design decisions](docs/explanation/design/index.md) · [Releasing](docs/agents/releasing.md) · [Code of conduct](CODE_OF_CONDUCT.md)
