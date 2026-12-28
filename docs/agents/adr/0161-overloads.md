# The checker chooses overloads at compile time and run time only decides overrides or the undecided

## Context

The org picks an overload from declared types, not from run-time values.

## Decision

The chosen overload travels with the call and the run-time class picks the override. Where the checker left a call undecided, run-time values and declared types decide with the shared rules, and private methods are virtual only in old API versions.

## Consequences

Run-time dispatch must not switch to another signature. Generic arguments are erased for native parameters and the checker checks the rest.

## In the code

- `packages/apex/interpreter/src/compile/call-sites.ts`, `onlyNative`: An enum constant's methods are the interpreter's own (enumMethod).
- `packages/apex/interpreter/src/calls/calls.ts`, `callMethod`: Instance call with virtual dispatch: user methods first, then the native class of the value. `chosen` is the overload the checker chose; without it (undecided, or the platform calling back) the run-time values choose.
- `packages/apex/interpreter/src/calls/frames.ts`, `toTypeArgs`: Converts arguments typed by a type variable to the object's type argument: `1` becomes `1.0` in a List\<Double> (case collections/029).
- `packages/apex/interpreter/src/compile/compile-calls.ts`, `ownCall.decided`: The chosen method is in the class or one it is nested in; an interface's own, in an abstract class, has no implementation here.
- `packages/apex/interpreter/src/compile/compile-calls.ts`, `ownCall`: A private method that is not virtual runs as the class that calls it declares it.
- `packages/apex/interpreter/src/compile/compile-calls.ts`, `ownCall`: Any other unqualified instance call is a call on `this`: virtual (case inherit/005).
- `packages/apex/interpreter/src/compile/compile-calls.ts`, `outwards`: The nearest of `from` and the classes it is nested in that `find` answers for, with what it answered. No overload of the name fits in a class: the search goes on in the enclosing class (inherit/048).
- `packages/apex/interpreter/src/program/dispatch.ts`, `signature`: A method's parameter types by the classes they name, so `Filter` and `SOQL.Filter` are one.
- `packages/apex/interpreter/src/program/dispatch.ts`, `isVirtual`: Whether a subclass's method of the same signature runs in the method's place. A private method is not virtual, but a `private virtual` one of a class at apiVersion 60 or lower is, with or without `override` (case tests/Tst_PrivateOverride).
- `packages/apex/type-checker/src/types/overload-rules.ts`, `nullRefused`: A null argument picks its overload by its declared type, not the value (case objects/121). A user class takes only its own type names; between native types it is mostly undecided, so not refused.
- `packages/apex/type-checker/src/types/overload-rules.ts`, `nullRefused`: Only a String or an Id passes to a String parameter (`Integer.valueOf(Object)` over `valueOf(String)` for a null Decimal or Location, cases numbers/102, objects/143, 144).
- `packages/apex/type-checker/src/types/overload-rules.ts`, `nullRefused`: A record type passes to an SObject parameter, to no Id, String or collection one (`setRecord(SObject)` over `setRecord(Id)` for a null User).
- `packages/apex/type-checker/src/types/overload-rules.ts`, `nullRefused`: A String converts to an Id by assignment, to no record or collection type (`setRecord(Id)` over `setRecord(SObject)` for a null String field).
- `packages/apex/interpreter/src/types/overload-types.ts`, `pickNativeOverload`: The native overload for a call: the first whose parameters accept the argument values. Where several fit, the declared types decide, as the org picks at compile time: a null fits every parameter (`Integer.valueOf(decimal)` is the Object overload, `valueOf(string)` the String one), and an Object argument is the Object overload's whatever it holds (`Date.valueOf(object)` refuses a String). The rules by name are the checker's (`declaredTypeRefused`).
- `packages/apex/interpreter/src/types/overload-types.ts`, `pickNativeOverload.decided`: The declared type decides, not the value: an Object argument is the Object overload's whatever it holds (the rule the checker shares, cases dates/010, ops/108).
- `packages/apex/interpreter/src/types/specificity.ts`, `fitsTypeArgs.fits`: A List\<Integer> is a List\<Object> but a Set\<String> is not a Set\<Object> (case objects/100).
- `packages/apex/interpreter/src/types/specificity.ts`, `fitsTypeArgs.fits.an`: A parameter names an inner class as its own class does (`Filter`), an argument by its full name (`SOQL.Filter`) (case types/043).
- `packages/apex/interpreter/src/types/specificity.ts`, `fitsTypeArgs.fits`: A List\<SObject> is passed where a List\<Account> is taken, and the narrower overload is chosen (case objects/130).
- `packages/apex/interpreter/src/types/user-overloads.ts`, `findMethod`: A method of `cls` or its nearest superclass whose parameters accept the arguments, so a subclass `f(String)` does not hide an inherited `f(Integer)`. If no level's types fit, the nearest arity match is used.
- `packages/apex/interpreter/src/types/user-overloads.ts`, `amongFits`: One of several overloads that all accept the values: by the type arguments the values carry, then by the shared rules over the declared types, then by the overload whose parameters name the values' own types (`f(String)` over `f(Id)` for a String, case objects/030), then by the most specific signature, which is how the platform calling back with no call site picks a batch's execute.
- `packages/apex/interpreter/src/program/registry.ts`, `accepts`: Whether a parameter of the named type accepts the value at runtime. Generic arguments are erased: `List<String>` accepts any List. The type checker checks the rest.
