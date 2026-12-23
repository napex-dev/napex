# Save checks run in the org's recorded order, from definitions in the mirror

ADR 0022 left the order of execution to "its own design". This is the first part of it: the **save checks** a record passes between its before triggers and its after triggers. There are four: validation rules, required custom fields, unique fields and duplicate rules. Flows, workflow rules and assignment rules are not part of this decision and are wired into the same sequence later.

**Definitions come from the source folders; the mirror names them.** _This section was first "Definitions live in the mirror", and is replaced by docs/adr/0025._ A validation rule, a duplicate rule and a matching rule run only from their files in the project's source folders (`.validationRule-meta.xml`, `.duplicateRule-meta.xml`, `.matchingRule-meta.xml`); where two folders hold a rule of one name, the later folder's is the rule. `napex org mock` reads no definition. It reads the names of each object's active validation rules and duplicate rules into the object's mirror file, so that a save of a record whose object has a rule that source lacks prints a warning, once per run, that names it. Required and unique fields are in the describe already.

The mirror format becomes 4. A mirror of an older format does not name the rules, so a run against one prints one warning that names the command to build it again.

Two facts found while building the first version, kept for the command that will fetch definitions (`napex org fetch-missing`, docs/adr/0025): no REST resource gives a duplicate rule's alert text, so duplicate rules and matching rules need a metadata retrieve; and the platform's standard matching rules come back from it without items, so a duplicate rule that uses one stays a gap once there is a record to compare with.

**The order is the recorded one.** Each check, its status code, message, error fields and its place against the others is built from a conformance case (dml/139, 142, 143, 145) and from nothing else. Where two checks fail on one row, the recording says which errors the row reports.

**What cannot be run is a gap.** A validation rule whose formula the engine cannot run stops the save of a record of its object with `not implemented: validation rule <Object>.<Rule>: <feature>`. A duplicate rule whose matching method is not built stops it the same way. A check is never skipped: a skipped check is a false pass.

**Duplicate rules match as the org matches.** Exact matching is built first, since it is what most rules use. The fuzzy matching methods follow, each from Salesforce's documented algorithms (Edit Distance, Jaro-Winkler, Keyboard Distance, Metaphone 3, Initials, Acronym, Name Variant, Kullback-Leibler, Syllable Alignment) and its documented thresholds, with cases recorded for each method before it is built. Until a method is built it is a gap.

**A child's change saves its parent.** When a child's insert, update, delete or undelete moves a roll-up, the org saves the parent, and a failure there fails the child's DML. Napex runs that **parent save** with the steps it has: the parent's triggers and save checks, as the recordings show them. Flows and workflow rules on the parent join when they are built. This replaces "Not modelled" in ADR 0022's roll-up amendment.

What the recordings show of it (cases dml/150-154):

- The org saves a parent when a child of it is inserted, deleted, undeleted or moved to or from it. An update saves it only when it changes a field the parent's roll-ups read: the summarized field or a filter's field.
- A grandparent is saved when the parent's summarized roll-up moved, even if its own total ends where it was (dml/153).
- A parent's rule or trigger error becomes the child row's error unchanged, with the parent's field names.
- When one parent of a save is refused, the others still run their after triggers and save their own parents before the attempt is rolled back and tried again without the refused one. The refused parent keeps the roll-up values it had, so the grandparent's total leaves its new children out (dml/151).
- A record's triggers see its roll-up values: 0 for a count or sum of a record that is being inserted (dml/150).

## Considered options

- **Read rules from source only.** First rejected here (no rules for a project that does not keep its objects in source), then chosen in docs/adr/0025: such a project fetches the definitions into a folder with a command of its own, and until then a warning names the rules that did not run.
- **Skip a rule the engine cannot run, with a warning.** Rejected: the test then passes locally and fails in the org.
- **Refuse to run against a mirror of an older format.** Rejected: it stops every project on upgrade. Staying silent, as ADR 0021 did for blank settings, was rejected too: rules that quietly do not run are false passes.
- **Exact duplicate matching only, fuzzy as a permanent gap.** Rejected: the aim is what the org does. Fuzzy methods are built from the documentation and pinned by recordings.

## Consequences

- Some tests that pass today will fail or stop with a gap once the checks run, because they passed falsely.
- Building a mirror makes two more queries: the names of the active validation rules and of the active duplicate rules.
- Name Variant matches on a name dictionary Salesforce does not publish. What the recordings cannot pin stays a gap for that method.
- A roll-up is still computed on read (ADR 0022). The parent save needs to know whether a child's change moved a roll-up's value, so it compares the value before and after the child is stored.
