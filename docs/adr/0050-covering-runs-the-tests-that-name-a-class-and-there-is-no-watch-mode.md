# `test --covering` runs the tests that name a class, and there is no watch mode

The red-green loop had two commands: one test, or all of them. Nothing stood between, so a change that broke a neighbouring test showed only in the full run. A watch mode was the first idea for closing that. The loop is mostly run by agents, though, and an agent needs a command that ends with an answer.

`napex test --covering <Class | file>...` runs the test classes that name the given classes. The loop is then: one method while red, `--covering` once green, `--all` at the end.

- **Naming, not reaching.** A test class is selected when its own source names the class, in code or in a string (`Type.forName`). Comments do not count. Reachability follows every name, so in a connected project it selects nearly everything: in NPSP the median production class is reached by 366 of 396 test classes and named by 1, and 90% are named by 6 or fewer.
- **A trigger is covered by the tests that name its object.** No test names a trigger.
- **The selection is partial, and the output says so.** A test that reaches the class only through another class is not run. `--all` is the full check.
- **Nothing selected is not a pass.** When no test class names any of the classes, the run says so and exits `1`. When some are covered and others not, the exit code is that of the tests that ran, and the others are named (`covering.uncovered` in `--json`). In NPSP 122 of 639 production classes are named by no test.
- **The classes are given, never read from git.** Several agents edit one checkout, so its changed files are not one agent's change.
- **Other metadata is refused.** Nothing tells which tests a field or a flow matters to, so the message points to `--all`.
- **A compile error is printed once**, with the test classes it stops. One broken class is one mistake.

## Considered options

- **`--watch`.** Rejected: whoever reads the output must work out which edit a result belongs to, and a process has to be kept and stopped. What it saves is opening the project again, about a second in NPSP. A later feature that needs file watching brings its own.
- **Selecting by reachability.** Rejected on the counts above: it is `--all` under another name.
- **Naming tests first, then the reaching ones.** Rejected: the answer an agent waits for would come at the end of nearly the whole suite.

## Consequences

- A class tested only through its callers is uncovered, and `--covering` says so instead of finding those tests. Name the caller as well, or run `--all`.
- A test class that names a widely used object is selected for each trigger on it: 198 of NPSP's 396 for its Account trigger.
