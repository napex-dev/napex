# napex gaps

List what your code uses that Napex cannot run yet. Nothing is run.

```sh
napex gaps                      # the whole project
napex gaps InvoiceServiceTest   # what one test class can reach
```

`--all` lists every one, not only the first 15 of each kind.

Some Gaps depend on a value and only show in a run. [`napex test --census`](test.md#--census) finds those.
