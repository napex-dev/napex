# Missing native members are found by the checker and reported by `gaps`

A Gap was only seen when a run met it. The parser marks syntax it cannot map, and `napex gaps` listed that, but a native method the registry lacks (`System.abortJob`) got the type `unknown` and no word (docs/adr/0006). ADR 0039 left a static scan for later; this is it.

The checker already resolves every call's receiver and has the registry at hand, so it notes what the registry lacks as it goes: methods, properties, constructors and classes. `napex gaps` reports them, for one test class or, without one, for the whole project.

- **A note is never a compile error.** The registry lacking a member says nothing about the org, so ADR 0006 stands. The notes are a field of the check's result that only `gaps` reads.
- **It judges by the runtime's rules, not by the registry alone.** An Id has a String's methods, an enum its built-in ones, an interface those of the class behind it, and `Site` is an object as well as a class. A member flagged in a conformance case that passes is a false hit.
- **What the checker cannot tell is counted and said.** A call on an unknown type, or a member named by data (`memberLookup`), is `unresolved`: neither missing nor fine. The report prints the number, so an empty list is not read as "no Gaps".
- **Ranked by the test classes near it.** Reachability follows every name, so in a connected project nearly every test class reaches every member (366 of 367 in NPSP) and that count ranks nothing. The first key is the test classes whose own source holds a use or names a class that does; reachability is the second, where 0 marks code no test waits on.

## Considered options

- **Report them in `napex check`.** Rejected: `check` lists what the project must fix or fetch. A missing native member is Napex's to build.
- **Compare against a full list of the platform's methods.** Rejected for this: it lists what no project uses. It would also tell a wrong name from a missing one, which this cannot.
- **Replace the census.** Rejected: most Gaps depend on a value (`String.mid` with a negative argument), and only a run meets those. The scan gives the first batch of work, the census the rest.

## Consequences

- A native class whose members the registry holds only behind a `memberLookup` hides its missing ones. Declaring them as `fields` makes them visible to the scan.
- `napex gaps` exits `1` on a project where every test passes, when code that no test runs uses a missing member.
