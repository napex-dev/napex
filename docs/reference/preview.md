# Component preview

See your Lightning web components in a browser, calling your real Apex. Nothing is deployed.

```sh
napex preview --seed org-data               # every component
napex preview invoiceList --seed org-data   # one component
```

Your Apex reads and writes the [seed data](configuration.md#seed-data) in memory. The files never change, and callouts are never sent.

[Preview a component](../how-to/preview-a-component.md) has the steps.

## The panel

| Tab | What you do there |
| --- | --- |
| **Calls** | See each Apex call, with its arguments, result, debug lines and time |
| **Mocks** | Choose what a call answers: a result, an error or a delay |
| **Component** | Set `recordId` and the `@api` properties |
| **User** | Run as another user, profile or permission set |

The bar above has the width, the theme and **Reset data**. The URL holds what you see, so you can share it with a person or an agent.

## Saving a file

| You save | What happens |
| --- | --- |
| HTML or CSS | Swapped in place. The component keeps its state |
| JavaScript | The component starts again |
| Apex or metadata | Your data stays, and the component fetches again |

A compile error shows over the component, with its file and line.

## States

A state is a named set of mocks and properties, kept in `napex-preview/<component>.json`:

```json
{
  "states": {
    "broken": {
      "recordId": "001000000000001AAA",
      "mocks": {
        "InvoiceController.getInvoices": { "result": [{ "Name": "INV-1" }] },
        "InvoiceController.send": { "error": "The mail server is down" },
        "lightning/uiRecordApi.getRecord": { "delay": 2000 }
      }
    }
  }
}
```

A mock has a `result`, an `error` or `"never": true`, and can have a `delay` in milliseconds. Open a state with `--state broken`.

## Flags and URL

Each flag has a URL parameter, so an agent can change the page without the panel.

| Flag | URL | What it sets |
| --- | --- | --- |
| `--state <name>` | `state` | A saved state |
| `--record-id <id>` | `recordId` | The record |
| `--prop <name>=<value>` | `p.<name>` | An `@api` property |
| `--width <px>` | `width` | The width |
| `--as <username>` | `user` | An existing user |
| `--as-profile <name>` | `profile` | A new user with this profile |
| `--as-perms <a,b>` | `permsets` | Its permission sets |
| `--as-psgs <a,b>` | `psgs` | Its permission set groups |
| `--as-role <name>` | `role` | Its role |
| `--callout-mock <Class>` | `callout` | The `HttpCalloutMock` that answers callouts |
| `--host page\|modal` | `host` | A page or a quick action |
| `--slds 1\|2` | `slds` | The design system |

The component alone is at `/frame/<component>`. Its `<html>` has `data-napex="ready"` or `"failed"` once it has loaded.

With `--json` the preview writes one JSON object per line: first the URL and any problems, then each call, toast, error and reload. The server's [HTTP calls](../explanation/design/preview.md#http-calls) are in the design notes.

## What works

[Every base component and wire](https://napex.dev/features#components) is on the Features page.

| Part | Support |
| --- | --- |
| Apex, wired and imperative | Yes |
| Base components | Salesforce's published ones |
| `uiRecordApi`, `uiObjectInfoApi` | Yes |
| Record forms, record picker | Yes, with [small differences](../explanation/design/preview.md#differences-from-the-org) |
| Toasts, modals, navigation, message channels | Yes |
| Labels, static resources, custom permissions | Yes, from your source |
| `lightning-input-rich-text` | Not yet |
| Related lists, list views, GraphQL, `empApi` | Not yet |
| Apex continuations | Not yet |

What does not work yet shows as a **Gap** on the page and in the log.

SLDS 2 is not included. Run `npm install @salesforce-ux/design-system-2` to use it.

## Optional dependencies

Only the preview needs Napex's optional dependencies. [A CI job can leave them out](../how-to/run-in-ci.md#install).
