# A method name Apex does not have is a compile error on List, Set, Map and String

`l.nope()` ran until it raised `not implemented: List<String>.nope()`, where the org refuses to compile it. ADR 0006 kept the checker silent because the registry holds only what Napex has built, and ADR 0049 rejected a full list of the platform's methods for `gaps`, which could therefore not tell a wrong name from a missing one. For these four classes this supersedes both.

An instance call is judged by its name alone:

1. built (in the registry, superclasses included): as before;
2. not built, listed by the Apex Reference Guide: a Gap, listed by `napex gaps`;
3. neither: the org's compile error, not listed by `gaps`.

The names are checked in, `packages/stdlib/src/documented-methods.ts`, and reach the checker through the registry (`documentedMethods`), so no run depends on the docs index. `node scripts/build-method-names.ts` regenerates the file after `napex docs build`.

- **Names only.** The guide lacks some overloads (`List.sort(Comparator)`), so a known name with other arguments stays as before.
- **What compiles without being listed** is left alone: `equals`, `hashCode`, `toString`, and `addError` on a String (a record's field). `clone` is not one of them: String has none (case types/087).
- **A receiver of unknown type** is still never an error (ADR 0006).

## Considered options

- **Every native class.** Rejected for now: each class needs its names compared with what the org compiles, and the four cover the mistakes seen.
- **Read the docs index at check time.** Rejected: it exists only on machines that built it, so the same code would compile on one and not on another.

## Consequences

- A method the guide leaves out and Napex has not built is a false compile error. The fix is to build it, or to add it to the exemptions with a recording.
- A new release needs the script run again.
