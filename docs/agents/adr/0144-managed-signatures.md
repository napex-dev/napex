# Managed package signatures come from the Tooling API's SymbolTable, and their gaps are handled on reading

## Context

A managed package hides its source, so its global API is read from ApexClass.SymbolTable. The SymbolTable drops type arguments of collections, and concurrent queries can return all-null tables. sf reports a failed query as JSON on stdout with a non-zero exit.

## Decision

Only global members are kept and same-package type names are qualified with the namespace. An answer with classes but no symbol table is asked for again. Erased collections get Object arguments, and stubs are extensible so a fake can extend them.

## Consequences

A null SymbolTable on only some classes is normal and must not fail a pull. Overloads differing only in an erased argument render once.

## In the code

- `packages/apex/classes/src/managed-packages/fake-source.ts`, `ERASED`: Collection types the org's SymbolTable reports without their type arguments.
- `packages/apex/classes/src/managed-packages/fake-source.ts`, `fakeSource.key`: Overloads that differ only in an erased type argument render the same.
- `packages/real-org/src/managed-package.ts`, `pullSignatures`: Reads a managed package's signatures from an org where it is installed: the Tooling API's ApexClass.SymbolTable for every class in the namespace. Only reads; any org with the package works, a sandbox is enough. Two of these queries at once against one org can leave one with every SymbolTable null, so that answer is asked for again. A null SymbolTable on some classes only is normal: the package's non-global ones.
- `packages/real-org/src/managed-package.ts`, `sfQuery.e`: With --json, sf reports a failed query as JSON on stdout and exits non-zero.
- `packages/apex/classes/src/managed-packages/signatures.ts`, `Param.type`: Apex type name; same-package types are namespace-qualified. Generic arguments may be missing: the org's SymbolTable reports `List<SObject>` as `List`.
- `packages/real-org/src/managed-package.ts`, `fromSymbolTables`: Signatures from the SymbolTables of a namespace's classes. Keeps only global classes and members: what a subscriber org can call. Same-package type names are qualified with the namespace, so they resolve to the package's classes and not to an org class of the same name.
- `packages/apex/classes/src/managed-packages/package-stubs.ts`, `classDef.extensible`: Fakes extend their stub implicitly; Apex code may extend a virtual package class too.
