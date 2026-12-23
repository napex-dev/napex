# Preview a component

See a Lightning web component work with its Apex, before you deploy either.

## 1. Add some records

Put CSV files in a folder, one per object. The component's Apex reads them:

```
org-data/
└── Invoice__c.csv
```

[Seed data](../reference/configuration.md#seed-data) has the format.

## 2. Open the component

```sh
napex preview invoiceList --seed org-data
```

Open the URL it prints. Save a file in your editor, and the page follows.

## 3. Try the hard cases

In the **Mocks** tab, make a call fail, wait or answer something else. In the **User** tab, run as someone with less access.

## 4. Keep a case

Choose **Save as…** in the state menu above the component, and name it. Commit the file it writes in `napex-preview/`, and anyone can open the same case:

```sh
napex preview invoiceList --seed org-data --state broken
```

[Component preview](../reference/preview.md) has every flag and what is supported.
