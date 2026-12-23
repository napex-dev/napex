# Conformance

Napex's behaviour is never guessed. Every behaviour is pinned by a **conformance case**: a script that ran in a real scratch org, with its outcome recorded. The local run must produce the same outcome.

```console
$ napex conformance check
 ✓ types/030-variable-used-before-declaration-in-block.apex  <1 ms
 ✓ userinfo/001-running-user.apex  8 ms

 1,639 pass · 5 fail · 5 not implemented  8.9 s
```

## A case

Cases live in `packages/conformance/cases/<area>/`. A case is a pair of files:

```apex
// cases/assert/001-passing.apex
Assert.areEqual(1, 1);
Assert.areNotEqual('a', 'A');
Assert.isInstanceOfType(new Account(), SObject.class, 'msg');
System.debug('ok');
```

```json
// cases/assert/001-passing.expected.json — the recording
{
  "apiVersion": "68.0",
  "compiled": true,
  "compileProblem": null,
  "debug": [{ "line": 18, "level": "DEBUG", "message": "ok" }],
  "exception": null
}
```

A recording holds whether the script compiled (and the compile error if not), every debug line, and the uncaught exception. The local outcome has to match all of it, including the exact message text.

| Kind | Files | Runs as |
| --- | --- | --- |
| Script | `NNN-name.apex` | Anonymous Apex |
| Script with classes | `NNN-name.apex` + `classes/*.cls` | Anonymous Apex, after the classes are deployed |
| Test class | `cases/tests/Tst_Name.cls` | An Apex test run, with per-method outcomes |

Areas group cases by feature: `core`, `collections`, `strings`, `soql`, `dml`, `triggers`, `json`, `describe` and so on.

## Recording

```sh
napex conformance record --target-org sandbar-conformance soql/073
```

Recording deploys the case's classes unless the org already holds them, runs it in the org and writes `*.expected.json`. It **refuses any org that is not a scratch org**: a Dev Hub only creates the scratch orgs ([ADR 0001](adr/0001-scratch-orgs-are-the-oracle.md)).

The conformance scratch org holds a few custom objects and a managed package that some cases need. `packages/conformance/org/` has the source and setup steps, and `packages/conformance/org-data/` holds what the org has that the standard schema and its source do not. A case runs against the standard schema of its variant plus the org's source and that data (docs/adr/0029), as a user's project does; there is no conformance mirror.

A case that crashes the local run is reported as that case failing (`crashed: ...`) and the other cases still run.

## Adding a behaviour

1. Read what Salesforce documents: `napex docs <Class.member>` ([CLI reference](cli.md#docs)). Write a case that shows the behaviour, including the edge cases the docs leave open: nulls, empty collections, the error message.
2. Record it in the scratch org. A script case the docs settle in full may have a `<name>.documented.json` instead: a recording's shape plus the `source` (guide, version, page, quote). The check marks it `from the docs, not recorded`, and recording the case replaces it ([ADR 0048](adr/0048-the-documentation-is-read-before-the-org-is-asked.md)).
3. Run `napex conformance check <filter>`. It fails or reports `not implemented`.
4. Implement it until the case passes.
5. Run `npm run typecheck`, `npm test` and `npm run check:conformance`. All must pass. `check:conformance` fails on a case that does not match its recording and is not in `packages/conformance/known-gaps.json`; remove the case from that list when it passes.

Never edit a recording by hand to match what Napex does. If the org's behaviour looks wrong, it is still the behaviour to match.

## Known limits

- Script cases run as an administrator. Sharing and object and field permissions are pinned by test cases that use `System.runAs`; [Security](security.md#recorded-or-taken-from-documentation) lists which.
- A `null` argument chooses its overload by the runtime value alone, so `Database.insert(record, (Database.DmlOptions) null, level)` and `Database.delete((List<Id>) null, ...)` do not give the org's messages.
