# napex run

Run a script, like anonymous Apex.

```sh
napex run script.apex --seed org-data
```

Prints each `System.debug` with its line number. `--seed` gives the script [records to read](../configuration.md#seed-data).

## Follow a save

```sh
napex run script.apex --trace
```

`--trace` prints one `TRACE` line for each step of every save, between the `System.debug` lines:

```
TRACE Account insert beforeTriggers: rows 0, 1
TRACE Account insert customValidation: rows 0, 1
TRACE Account insert customValidation: row 1 refused: FIELD_CUSTOM_VALIDATION_EXCEPTION: Name the account
TRACE   Contact insert beforeTriggers: row 0
```

Each line names the object, the event, the phase and the rows of the list it has. A save inside a save, from a trigger, a flow or a parent's roll-up, is indented. Rows count from 0. `--json` gives the same lines in `debug`, with the level `TRACE`.

## Heap

`--heap strict`, `warn` or `off` says what happens when the script holds more than the heap limit, [as for a test](test.md#heap).

## `--json`

| Key | What it holds |
| --- | --- |
| `compiled`, `compileProblem` | Whether the script compiled, and why not |
| `debug` | Each line: `line`, `level`, `message` |
| `exception` | `type`, `message` and `line`, or `null` |
| `peakHeap` | The most the script was seen to hold, in approximate bytes. Not with `--heap off` |
| `notImplemented` | The Gap that stopped the script, or `null` |
