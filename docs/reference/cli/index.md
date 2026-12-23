# Napex CLI

Every command runs from anywhere inside your Salesforce project.

```sh
npm install -g @napex/cli
```

## Commands

| Command | What it does |
| --- | --- |
| [`napex test`](test.md) | Run tests |
| [`napex run`](run.md) | Run a script, like anonymous Apex |
| [`napex preview`](preview.md) | Open your Lightning web components in a browser |
| [`napex check`](check.md) | Find compile errors and missing metadata |
| [`napex gaps`](gaps.md) | List what your code uses that Napex lacks |
| [`napex package add`](package-add.md) | Read a managed package from an org |
| [`napex fake`](fake.md) | Write a fake of a package class |
| [`napex docs`](docs.md) | Look something up in Salesforce's guides |
| [`napex cache clear`](cache-clear.md) | Empty the cache |

Flags that describe your org, such as `--person-accounts`, are in [Configuration](../configuration.md#project-flags).

## Output for scripts and agents

`--json` prints the result as data. Every command that reports something takes it.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Everything passed |
| `1` | A failed test, a Gap or a compile error |
| `2` | A wrong command, such as an unknown flag |
| `3` | `napex check` found missing metadata |
