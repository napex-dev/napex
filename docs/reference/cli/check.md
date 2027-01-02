# napex check

Find compile errors, and metadata your source uses but does not contain.

```sh
napex check
napex check --fetch-missing --target-org my-sandbox
```

It only reports errors it is sure of.

## Flags

| Flag | What it does |
| --- | --- |
| `--references` | Show which files use each missing item |
| `--package-xml <file>` | Write a `package.xml` of the missing items. The file is overwritten, or removed when nothing is missing, only if `check` wrote it; any other existing file is refused (exit 2) |
| `--fetch-missing[=<folder>]` | Retrieve them into your project. Your files are not overwritten |
| `--recursive` | Repeat until nothing new comes |
| `--target-org <org>` | The org to retrieve from. Default: your Salesforce CLI default |
| `--verbose` | Show every error, not only the first 20 |

`--fetch-missing` adds new labels to your labels file, or writes a file for each when your project splits its labels, and replaces an object file only when it holds no settings.

## `--json`

| Key | What it holds |
| --- | --- |
| `files` | How many classes and triggers were checked |
| `problems` | Compile errors: `message` and `loc` (`file`, `line`, `col`) |
| `missing` | `kind`, `name` and the `files` that use it |
| `hints` | What may be missing and cannot be named: `kind`, `object`, `message`, `files` |
| `warnings` | What the project had to say when it was opened |
| `written`, `merged`, `skipped` | With `--fetch-missing`: the files |
| `packageXml` | With `--package-xml`, when a file was `written` or `removed`: `file`, `action` |
