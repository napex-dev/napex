# Coding standards

What review holds a change to, beyond what a script checks. Where code goes is in [CLAUDE.md](CLAUDE.md).

## Parts

`npm run check:structure` checks the order of imports and the entries. A reviewer also reports:

## Recording or Gap

Each new or changed platform behaviour names its recording or its Gap, in the pull request: the conformance case that records it (such as `strings/012`), or the `not implemented: <feature>` it raises. Platform behaviour is whatever a user sees as the org's answer: a value, an exception, a message, a refusal, a save, an order. In the preview it is data and outcomes, not appearance (wording, icons, layout, timing).

An agent's memory or a documentation page is not evidence, and neither is a judgment of what the org would likely do. Documentation says what to record. The one rule is in [docs/explanation/design/principles.md](docs/explanation/design/principles.md#recording-or-gap).

A reviewer reports, as a breach:

- behaviour that names neither;
- a named case that does not show the behaviour;
- a default, fallback or caught error that answers where no recording does, in place of a Gap;
- a recording changed by hand or to match Napex.
