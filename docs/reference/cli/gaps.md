# napex gaps

List what your code uses that Napex cannot run yet. Nothing is run.

```sh
napex gaps                      # the whole project
napex gaps InvoiceServiceTest   # what one test class can reach
```

`--all` lists every one, not only the first 15 of each kind.

What one test class can reach follows the names its code writes, and the class names written whole in its strings, its custom metadata records and its flows' Apex actions. A run also finds a class or trigger whose name is put together while it runs, or whose object only a flow or the platform saves; `gaps` cannot follow those. `napex gaps` with no class lists the whole project.

Some Gaps depend on a value and only show in a run. [`napex test --census`](test.md#--census) finds those.

## `--json`

| Key | What it holds |
| --- | --- |
| `root` | The test class asked about, or `null` |
| `classes`, `namespaces` | How many classes were scanned, in all and per namespace |
| `parseErrors` | Classes that do not parse |
| `gaps` | Unsupported syntax: `feature`, `count`, `examples` |
| `missing` | Missing members: `feature`, `count`, `examples`, and the test classes that use it `direct`ly and that `reached` it |
| `nativeUses` | Uses of native classes: `total`, and `unresolved`, which the checker cannot tell |
| `warnings` | What the project had to say when it was opened |
