# A user method's overload is chosen once, by the checker

Apex picks an overload at compile time, from the declared types. The interpreter picked it again on every call, from the run-time values, and then broke ties with the declared types it had thrown away.

The checker now keeps its choice for each method call, `new`, `this(…)` and `super(…)`. The interpreter runs that declaration and only does virtual dispatch on it: the method of the same signature nearest the object's class. It chooses from the values only for a call with no choice, because the checker could not tell (docs/adr/0006) or did not run, as when the platform calls back.

The rules are one module, `types/src/overload-rules.ts`, which the checker and the run-time fallback both call with their own view of types. A choice is made only where it is certain: one overload fits, or every type is known and one overload has the arguments' own types or is the most specific of those they are subtypes of, with no more specific one that an argument might convert to. Anything else is left undecided.

The choices are kept beside the static types, in a map keyed by the call's AST node. The AST is shared between runs (docs/adr/0018), so nothing is written on it: each check sets or forgets the choice for every call it visits.

## Considered options

- **Write the choice on the AST node.** Another run, with other classes loaded, reads the same node.
- **Choose in the interpreter only, and cache the result.** The values of one call do not say what the declared types of the next are, and the two sets of rules stay apart.
- **Make the checker always decide.** Its knowledge has gaps, and a guess would silently run the wrong method.

## Consequences

- A decided call does no overload work: its argument expressions are not kept, and the implementation on a class is looked up once.
- The native library's overloads are not covered: they are still chosen per call from the values and the declared types.
- Where the org is shown to choose otherwise, the rule is fixed in `overload-rules.ts` or the shape is left undecided. The interpreter gets no special case.
