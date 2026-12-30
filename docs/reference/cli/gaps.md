# napex gaps

List what your code uses that Napex cannot run yet. Nothing is run.

```sh
napex gaps                      # the whole project
napex gaps InvoiceServiceTest   # what one test class can reach
```

`--all` lists every one, not only the first 15 of each kind.

What one test class can reach follows the names its code writes, and the class names written whole in its strings, its custom metadata records and its flows' Apex actions. A run also finds a class or trigger whose name is put together while it runs, or whose object only a flow or the platform saves; `gaps` cannot follow those. `napex gaps` with no class lists the whole project.

The whole project's list also names its active automations that are not built: assignment, auto-response and escalation rules, entitlement processes and Process Builder processes. Each stops only a save that would start it.

## Flows

The whole project's list also names every active flow with a step that is not built, with the step and the reason. They are grouped by the object and event whose save they stop, the object with the most such flows first; autolaunched flows, which Apex or another flow starts, come last. A flow that calls a subflow with such a step is listed too.

The count says how many of the active flows a test can start have every step built: record-triggered, platform event and autolaunched flows. Scheduled flows, screen flows and surveys are not counted; `--all` names them.

A flow counts as built when compiling it finds nothing that is not built. That does not say its values are right, and a Gap that depends on a value is not found.

Some Gaps depend on a value and only show in a run. [`napex test --census`](test.md#--census) finds those.

## `--json`

| Key | What it holds |
| --- | --- |
| `root` | The test class asked about, or `null` |
| `classes`, `namespaces` | How many classes were scanned, in all and per namespace |
| `parseErrors` | Classes that do not parse |
| `gaps` | Unsupported syntax: `feature`, `count`, `examples` |
| `missing` | Missing members: `feature`, `count`, `examples`, and the test classes that use it `direct`ly and that `reached` it |
| `automations` | Active automations that are not built, such as `assignment rule Route on Case`; empty for one test class |
| `nativeUses` | Uses of native classes: `total`, and `unresolved`, which the checker cannot tell |
| `flows` | `startable` and `built`, the count; `blocked`, each with `object`, `event` (`insert`, `update`, `delete` or `publish`, both `null` for autolaunched flows) and its `flows` with their `steps` (`step`, `reason`); and `apart`: `scheduled`, `screen`, `surveys`. All empty for one test class |
| `warnings` | What the project had to say when it was opened |
