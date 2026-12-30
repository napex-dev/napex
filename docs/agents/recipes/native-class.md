# A native class or method

Copy the model: `packages/apex/classes/src/system/featuremanagement.ts`, about 50 lines.

1. **Find the owner**: `grep -rn "defineClass('<Name>'" packages/apex/classes/src packages/apex/values/src`. Add the method to its `r.defineClass(...)`.
2. **A new class** gets a file that exports `defineNativeClasses(...)`, and one line in `packages/apex/classes/src/native-classes.ts`, or in `packages/apex/values/src/value-classes.ts` when it asks nothing of the org.
3. **The signature** is `params: ['String'], returns: 'Boolean', impl: (ctx, args) => ...`; an array of them makes overloads. The type checker reads it from here and needs no change.
4. **The method adapts.** What the org does goes in the part that owns it.
5. **Heap:** a class whose objects hold text or other values gives their size in `heapSize`, next to `instance`.

Building blocks:

- Values: `string`, `boolean`, `integer`, `decimal` from `@napex/apex-model`.
- The org's rows: `rowsNamed(orgRun(ctx), 'Object')`. Other state of a run is on `OrgRun` (`packages/org/src/records/run/run-state.ts`); a new kind is a field there and an entry in `org-run.ts`.
- What a method can ask the runtime: `NativeContext` (`packages/apex/model/src/contract.ts`).

What Apex sees is tested by a conformance case. For the rest, a unit test calls the part with fakes: copy `packages/org/src/saving/save.test.ts`, or take a context from `nativeContext` (`@napex/apex-model/org-kit`). A test that needs a whole runtime sits in `packages/project`.
