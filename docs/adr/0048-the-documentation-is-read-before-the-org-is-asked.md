# The documentation is read before the org is asked

Napex has two oracles for the platform's behaviour: Salesforce's documentation and a scratch org. An agent reads the documentation first and records in the org what it leaves open. This amends docs/adr/0001, docs/adr/0022 and docs/adr/0032, where a recording was the only proof. **A recording still wins over every other source.**

The order for a behaviour question is now:

1. a recording that already exists;
2. the documentation, where it states the behaviour (`napex docs`);
3. a new recording, for what the documentation leaves open;
4. The agent's judgment, as docs/adr/0032 has it.

## The docs index

`napex docs build` downloads six guides (Apex reference, Apex developer guide, SOQL and SOSL, Metadata API, SOAP API, object reference), converts them to Markdown, one file per class or topic, and writes an index of every class, member and heading. `napex docs <name>` looks a name up. The code is `packages/docs`.

- **Lookup is by name, then by words.** A member is found by its exact name, a topic by its title, and anything else by the words in the text. There are no embeddings: agents ask about names they already have.
- **Silence is an answer.** A member's entry says `not documented` where its text has no sentence on exceptions or on null, and a documented type without the member asked for says so. That is what tells the agent to record.
- **The structure comes from the PDF's bookmarks and fonts**, not from the layout of its text: each guide uses one font per role (heading, code, table head), so a signature or a table row is read whole over a page break.
- **It lives in `~/.cache/napex/docs/`**, one folder per release, shared by every worktree. The guides are Salesforce's copyright and are never committed; tests use a made-up guide.

## The documented outcome

A script case whose whole outcome the documentation states may have a `<name>.documented.json` instead of a recording: a recording's shape plus `source`, with the guide, release, page and sentence. `conformance check` compares against it, marks the case `from the docs, not recorded` and counts such cases apart. It is a file of its own kind so that it can never be taken for a recording. Recording the case deletes it.

It fits only what the documentation settles in full. Error messages, exception types, null handling and ordering are rarely stated: of 36 sampled recorded cases the guides settled 9 completely, and 12 of 131 recorded error texts appear in them. A case that needs one of those is recorded.

## Considered options

- **Commit the converted text.** Rejected: it is Salesforce's copyright.
- **An index per worktree.** Rejected: git-ignored files are not shared, and every new worktree would build it again.
- **Embeddings for search.** Rejected: a model and a store to maintain, for questions that name what they ask about.
- **A `documented: true` field in `*.expected.json`.** Rejected: every reader of recordings would have to check it, and one that forgets counts documentation as proof.
- **The stub classes in the Apex language server's jar.** Not used: many drop type parameters, and not every machine has the extension.

## Consequences

- Where the documentation and a recording disagree, the recording is the behaviour.
- The reference types loosely (`Object` for a list's element type, one entry for a call with an optional parameter), so a signature in a plugin follows the compiler or a recording where they differ.
- A new release needs `napex docs build --refresh`.
