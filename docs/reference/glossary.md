# Glossary

The words you meet in Napex's output and in these pages.

| Word | Meaning |
| --- | --- |
| **Gap** | Something Napex cannot run yet. The test stops with `not implemented` and the name of the feature |
| **Census** | A run that goes on past each Gap, to list them all |
| **Covering test** | A test class whose source names the class you changed |
| **Missing metadata** | An object, field, class or label your source uses, but does not contain |
| **Standard schema** | Salesforce's own objects and fields. It ships with Napex |
| **Seed data** | Records you give a run, as CSV files |
| **Stub** | A managed package's class, made from its signatures. Its methods return `null` |
| **Fake** | Apex you write to replace a stub |
| **Component preview** | A Lightning web component running in your browser, with its real Apex |
| **Mocked call** | A call in the preview that gets an answer you chose |
| **Preview state** | A named set of mocks and properties for a component, such as `empty` or `error` |
| **Recording** | What a real org did with a script. Napex has to do the same |
| **Conformance case** | One such script, with its recording |
