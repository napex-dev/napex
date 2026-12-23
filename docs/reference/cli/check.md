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
| `--package-xml <file>` | Write a `package.xml` of the missing items |
| `--fetch-missing[=<folder>]` | Retrieve them into your project. Your files are not overwritten |
| `--recursive` | Repeat until nothing new comes |
| `--target-org <org>` | The org to retrieve from. Default: your Salesforce CLI default |
| `--verbose` | Show every error, not only the first 20 |

`--fetch-missing` adds new labels to your labels file, and replaces an object file only when it holds no settings.
