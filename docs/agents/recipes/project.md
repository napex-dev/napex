# A project's Gaps and issues

## Closing its Gaps

Work in batches: fixing one Gap and running again shows only the next one.

1. **Scan.** In the project folder, `napex gaps --all --json` ranks the missing members. Take those with `direct` above 0 first and leave those with `reached` 0. Split them by the file that owns each class, so that parallel agents share no file.
2. **Record the batch in one run**, then build it by [native-class.md](native-class.md).
3. **Census.** `napex test --all --census --json` lists the Gaps that depend on a value, all at once. Batch those the same way.
4. Repeat from 3 until the census finds no new Gaps.

Write the JSON to a file and query it with `jq`.

## An issue from its run

1. Reproduce it: `napex test <Class.method> --verbose` in the project folder.
2. Names from a private org stay in `private/`. Cases use made-up `Sb_` objects that show the same behaviour.
3. Put the counts of `napex test --all` before and after in the PR body.
