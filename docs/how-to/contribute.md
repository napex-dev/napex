# Contributing

Point your agent at the repository. It is set up for one: `CLAUDE.md` says where code goes, and `docs/agents/recipes.md` has the steps for each kind of change.

## Something is not implemented

Give your agent this, with the message Napex printed:

```text
Clone https://github.com/napex-dev/napex and read CLAUDE.md.
Napex stops with "not implemented: <feature>". Build it by the recipe in
docs/agents/recipes.md, then open a pull request.
```

You need Node.js 24, and a scratch org if the behaviour has to be recorded. No scratch org? [Open an issue](https://github.com/napex-dev/napex/issues/new/choose) with the message and the line of Apex.

## What gets merged

- One concern per pull request.
- New behaviour comes with a recording from a real org.
- No code, names or data from a customer's org.
- `npm run typecheck`, `npm test`, `npm run check:structure` and `npm run check:conformance` pass.
