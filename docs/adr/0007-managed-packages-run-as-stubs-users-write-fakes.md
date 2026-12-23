# Managed packages run as stubs from their signatures; users write fakes in Apex

A managed package's source is hidden, but an org that has the package installed reports its global API: the Tooling API's `ApexClass.SymbolTable` lists every global class, constructor, method and property. `napex package add <Namespace> --target-org <alias>` saves this API as `napex/packages/<Namespace>.signatures.json` in the user's project and registers the package in `napex.json`. The runtime turns that file into a **package stub**: native classes under the package's namespace. Every method returns null, and every constructor does nothing. So code that calls the package type checks and runs without any work from the user.

To control what a package does, the user writes a **fake**. A fake is ordinary Apex under the package's namespace. `napex fake <Namespace>.<Class> [methods]` writes one to `napex/fakes/<Namespace>/` with the package's exact signatures, and sets the package's `fake` folder. The fake lives in the user's project, outside its source folders, so it is never deployed. A fake class with the stub's qualified name extends the stub implicitly. The methods it declares replace the stub's, and the ones it leaves out still return null. A fake may add members the package does not have, such as a buffer or a `reset()`, to keep state between calls.

Napex ships no fakes. The mechanism is the same for every package.

## Considered options

- **Built-in TypeScript fakes per package (a Nebula Logger plugin).** This was rejected. It covers one package, encodes guesses about its behaviour that no recording checks, and gives users no say in what it does.
- **Stubs as generated Apex source.** Every stub would run through the parser, checker and interpreter like any class. It was rejected because the SymbolTable erases generic arguments (`List<SObject>` is reported as `List`), and raw types are not valid Apex. Overloads that differ only in an erased argument would also be duplicates. Native classes accept erased types, and the checker never reports on them (docs/adr/0006).
- **A fake replaces the whole stub class.** This is simpler, but the user would have to write every method their code calls just to get null back. Per-method fallback keeps a fake as small as the behaviour it changes.
- **Fakes as TypeScript plugins.** The plugin API can already do this, but Apex is what the users of a Salesforce project write. Fakes are Apex.

## Consequences

- The rule from the start holds: "Their methods return null by default, or whatever a registered fake returns."
- Linking is by name: a class keyed `ns.Name` with no `extends`, whose name is a namespaced native class, gets `UserClass.stub`. The interpreter treats the stub as the class's native base, so instance methods, constructors (when the fake declares none), `instanceof` and statics (`nativeStatic`) fall back to it. The checker sees a foreign base and never reports on the fake's missing members.
- Gaps: stub properties and enum values (the SymbolTable shows enum values as static final properties) are not served. Package triggers, objects and fields are mirror work (Phase 3).
- Signatures are read from any org with the package installed, a sandbox included. The file is the package's API at that version: pull again after an upgrade.
- Generated fakes copy the package's signatures, so they match. A hand-edited method whose signature the package does not have is not reported yet, and the stub stays in place for it. `validate` could check fakes against the signatures.
- Erased collection types are written as `List<Object>` and `Map<Object, Object>` in generated fakes. Overloads that become identical are written once.
- ADR 0002's "Nebula Logger is a fake plugin" is superseded: Nebula Logger is a managed package like any other.
