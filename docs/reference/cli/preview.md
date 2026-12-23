# napex preview

Open your Lightning web components in a browser, calling your real Apex.

```sh
napex preview                               # every component
napex preview invoiceList --seed org-data   # one component
```

## Flags

| Flag | What it does |
| --- | --- |
| `--seed <dir>` | The [records](../configuration.md#seed-data) your Apex reads |
| `--record-id <id>` | The component's `recordId` |
| `--prop <name>=<value>` | Set an `@api` property. Repeatable |
| `--state <name>` | Open a saved [state](../preview.md#states) |
| `--width <px>` | Width of the component |
| `--host page\|modal` | Show it on a page, or in a quick action |
| `--slds 1\|2` | Design system version. Default: `1` |
| `--port <n>` | Default: `3377`, or a free one |

[Component preview](../preview.md) has the rest.
