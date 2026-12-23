# napex docs

Look up a class, method or topic in Salesforce's guides.

```sh
napex docs build   # once per machine
napex docs String.abbreviate
napex docs "order of execution"
```

Shows the signature, the description and the page. `--text` searches the full text, and `docs build --refresh` fetches a new release. Building needs `pdftohtml`, from [poppler](https://poppler.freedesktop.org/).
