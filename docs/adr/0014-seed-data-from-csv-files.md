# The org's existing data comes from the user's CSV files

A test with `@IsTest(SeeAllData=true)` reads the org's existing records, and so does anonymous Apex. Napex has no copy of them, and keeps none in the repo (docs/adr/0003). So the user may supply **seed data**: a folder of `<SObject>.csv` files, as `sf data export` or Data Loader writes them, passed with `--seed <dir>` or set as `seed` in `napex.json`. The folder belongs outside git when it holds real org data.

- `readSeed` (stdlib) reads the files against the mirror's describes into `SeedRecord`s before anything runs, so a bad file fails fast with its file, row and field.
- `createRuntime({ orgData })` holds them. `NativeContext.orgData()` gives them to plugins: to anonymous runs, and to test methods with `SeeAllData=true` on the method or class. Other test methods see none, as in the org.
- The `database` plugin starts the org store with a fresh copy of the records it is given. Changes a method makes do not reach the next method.

What a file may hold:

- The header names fields by API name, any case. An unknown field, or a column named twice, is an error. Columns through a relationship (`Owner.Name`) are left out with a warning; the lookup Id column carries the link.
- `Id` keeps the row's Id, 15 or 18 characters, and must have the object's key prefix. A row without one gets `<prefix>5B1…` (DML's are `5B0…`). Lookups are 15 or 18 characters.
- Values are typed by field: checkbox (`true`/`false`/`1`/`0`), `int`, number fields as Decimal, dates (`2026-01-31`), date/times (`2026-01-31T10:00:00Z` or with an offset; a date alone is its midnight in GMT), times (`10:00:00`), everything else as text. An empty cell is null; a checkbox not in the file gets its default.
- Address, location and base64 columns are left out with a warning until those value types exist.

## Considered options

- **Run SeeAllData tests against an empty org, or report them as gaps.** Both are honest about missing data. Seeding lets the user choose what the org looks like, and costs a flag when they don't.
- **Pull records from the org on each run.** Org data would flow through the tool on every run, and tests would depend on a connection. A file the user exports is explicit and offline.
- **Convert values in the store when the run starts.** Errors would surface in the middle of a test. Reading the files once, up front, reports them before any code runs and does the work once per command.

## Consequences

- Seeding is a local convenience, not org behaviour: no conformance case records it. Whether a SeeAllData test passes depends on the seed matching the org.
- Formula and roll-up values in a file are stored as given; Napex does not compute them.
- `SeeAllData=true` in a class with `@TestSetup` is a compile error in the org; Napex reports such methods as a gap until the org's message is recorded.
- A file whose name is no SObject in the mirror (`success.csv`, an export log) is left out with a warning; dot-files are ignored.
