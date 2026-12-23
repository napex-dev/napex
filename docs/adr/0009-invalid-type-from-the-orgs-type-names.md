# "Invalid type" comes from the org's type names, the project's objects and the scratch org's mirror

A type name that the checker cannot resolve is a compile error, `Invalid type: Foo`, only when nothing in the org or the project can answer to it. The checker resolves user classes and native classes itself. For everything else it asks `OrgTypes.mayBeType(name)`, which says false only when certain. Without `OrgTypes` it reports nothing new (docs/adr/0006).

- **The mirror lists the org's Apex type names** in `types.json` (mirror format 2):
  - every platform type by namespace, from the Tooling API's `completions?type=apex`, which is what the Developer Console offers;
  - every Apex class and interface of the org, from `SELECT NamespacePrefix, Name FROM ApexClass`, managed packages included.
- **A name may be a type** if it is:
  - a platform type in any namespace, written bare or as `Namespace.Type`;
  - an SObject of the mirror, bare or as `Schema.X`;
  - one of the org's classes, bare or as `ns.Name`. A namespaced class also counts bare: code in its own namespace writes it so, and the org itself may be namespaced.
  
  Platform types outside `System` also count bare (`SingleEmailMessage`). The org may reject that, but whether every namespace needs the prefix has not been recorded, so the checker stays silent.
  
  A dotted name whose left side is a type or a namespace the checker cannot list the inner types of is never invalid: `Flow.Interview.My_Flow`, `Outer.Inner` of an org class, `ns.Cls.Inner`.
- **Certain only with a complete mirror that has `types.json`.** A mirror built from source has neither, so it never makes a name invalid.
- **The project's source objects count as types.** The project is often ahead of the org the mirror was built from: its new objects are not in the mirror yet. `orgTypes(project)` adds every folder under an `objects/` folder of the sources, and any `X__suffix` of a custom object `X__c` (`X__History`, `X__Share`), with and without the source's namespace prefix.
- **Marker interfaces are added by hand.** The completions leave out types with no members: `Database.AllowsCallouts`, `Database.RaisesPlatformEvents`, `Database.Stateful`. `validate` on a real codebase found `AllowsCallouts`. Add others the same way when `validate` reports one.
- **A bare name inside a class with a superclass that is not user code is never invalid:** it may be an inner type inherited from that superclass.
- **Conformance cases use the scratch org's mirror.** `packages/conformance/mirror/` holds the `mirror.json` and `types.json` of the scratch org that records the cases. They are platform names, not org data (docs/adr/0003). Object files are added only for the objects cases use, because the whole mirror is 31 MB.

## Considered options

- **A built-in list of platform types, kept by hand.** No org is needed, but the platform has 9,353 types in 152 namespaces, and the list would fall behind each release.
- **Only the stdlib's native classes and the mirror's SObjects.** The stdlib describes a fraction of the platform, so `Messaging.SingleEmailMessage` would be reported as invalid. That breaks soundness (docs/adr/0006).
- **Only the mirror, without the project's source objects.** `validate` then reported thousands of false errors on a project with objects its sandbox did not have yet.
- **Conformance cases without type names.** Cases types/005 and 020 would stay red, and the rule would not be tested against the oracle at all.
- **Commit the scratch org's whole mirror.** At 31 MB it is too big for the repo, and most cases use no SObjects.

## Consequences

- A format 1 mirror is read as one without `types.json`: everything works as before, and "Invalid type" is never certain. Build it again to get the type names.
- An org class that the project does not have as source is a valid type name, but it cannot run locally. The runtime raises a gap where it needs it (`not implemented: type Foo`).
- If the completions or the `ApexClass` query fail, the build reports the skip. The mirror stays complete for objects, and "Invalid type" is then never certain.
- Type names are checked where the checker resolves a written type: declarations, `new`, casts, `instanceof`, `catch`, parameters, and fields when used. A field whose type is never used is not checked.
- The conformance mirror is rebuilt by hand. On a new scratch org, first deploy `packages/conformance/org/` (`sf project deploy start --source-dir main` from that folder) and assign the permission set `Sb_Conformance`. Then run `napex org mock --from-org sandbar-conformance` into a temporary project, and copy its `mirror.json`, `types.json` and the object files cases need.
