# The type checker reports only what it is sure of

The type checker (`@napex/types`) runs before any code: it finds compile errors and gives every expression a static type the interpreter reads. Its knowledge has gaps: the stdlib describes a fraction of the platform, there is no mirror of the org's objects yet, and a superclass may be a native or unknown class. Wherever it cannot tell, the type is `unknown`, and `unknown` never causes a compile error. A compile error is reported only when it is certain, with the org's exact message, which conformance cases now compare.

- **Certain:** unknown locals and script methods, fields and methods of user classes whose whole lineage is user code, constructors of user classes, override, interface and super-constructor rules, `static` and `virtual` rules for script and inner classes, `===` on primitives and on `null`, instanceof between user classes, assignments and conditions between primitives.
- **Not certain:** anything on a native or unknown type, members of classes extending `Exception` or an unknown class, SObject constructor arguments (`new Contact(LastName = 'x')`).
- **Unknown type names** are not "Invalid type" unless the org's type names say so: the name may be an SObject or a platform class. With a complete mirror that lists the org's Apex types, a name nothing answers to is "Invalid type" (docs/adr/0009, cases types/005, 020). Otherwise the runtime raises a gap where it needs the type (`not implemented: type Foo`), so no run silently guesses.
- The interpreter prefers the checker's static type, then falls back to what it can tell itself (literals, names, casts).

## Considered options

- **Report every name the checker cannot resolve.** This catches more, but a false compile error stops code the org runs. It was rejected because `napex validate` must report nothing on code an org compiles.
- **Type check inside the interpreter, lazily.** It was rejected: compile errors must stop a script before its first statement runs, as in the org.

## Consequences

- A loaded class with a problem fails the run as a compile problem naming the file and line. Loaded classes compile in the org, so such a problem is a checker bug, reported loudly.
- `validate` is the soundness check: run it over a codebase an org compiles after changing the checker.
