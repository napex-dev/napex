# Language

## One reference value kind

Every object is `{ t: 'Ref', v: ApexObject }`. An `ApexObject` carries its runtime type with type arguments, its user-declared fields and an opaque `native` slot owned by a native class. One shape covers user objects, native objects and user classes that extend native ones. The tag is `Ref` so that it is not confused with Apex's `Object`.

`List`, `Set` and `Map` are native classes, not interpreter tags. The interpreter reaches them through protocols (`iterator()`, `get`, `set`), and key equality has one definition. `v instanceof T` is true exactly when `(T) v` succeeds.

## SObject values carry their describe

`new Account()` is a `Ref` whose native slot holds the object's describe, the fields that were set in the order first set, and the parent records. The Apex model owns the shape, because the runtime creates SObjects and field access is syntax. A field a partial describe does not list is a Gap, not an error.

`Field is not writeable` comes from the field's definition, not from the user's permissions: classes compile against the org's schema.

## Exceptions are objects, carried by one TypeScript error

The interpreter unwinds with `ApexException`, which carries type, message, line and, once there is one, the Apex object. Native code raises without an object, and the object is made only when a `catch` needs it. That lets an exception of an unregistered class pass through code that never catches it.

- The reported line is where the object was constructed, not thrown.
- A raised exception prints as `System.NullPointerException: msg`, one constructed by Apex as `ListException:[]: msg`.
- `System.LimitException` and `System.AssertException` are never caught.

## The type checker reports only what it is sure of

Wherever the checker cannot tell, the type is `unknown`, and `unknown` never causes a compile error. A false error would stop code the org runs. A certain error has the org's exact message. `napex check` on a codebase that compiles in an org is the soundness test after changing the checker.

`Invalid type` is certain, because a type name is valid only when it is a platform type, an SObject of the project schema or a class in source.

## Method names on List, Set, Map, String and records

An instance call on these is judged by its name: built, a Gap when the Apex Reference Guide lists it, else the org's compile error. The names are checked in (`packages/apex/classes/src/system/documented-methods.ts`), so no run depends on the docs index; `scripts/build-method-names.ts` regenerates them. A known name with other arguments is never an error, since the guide lacks some overloads. A record's names are those of `SObject`. `Location` and `Address` list their own names, and their read-only properties, in `packages/apex/values/src/address.ts`.

## Missing native members are notes, not errors

The checker notes methods, properties, constructors and classes the registry lacks, and only `napex gaps` reads the notes. The registry lacking a member says nothing about the org. Uses on an unknown type are counted as unresolved, so an empty list is not read as "no Gaps". The ranking counts test classes that name the member or a class using it, because reachability connects nearly everything in a real project.

## The checker chooses a user method's overload

Apex picks an overload at compile time, so the checker does, by the rules in `type-checker/src/types/overload-rules.ts`. The interpreter runs that declaration and only does virtual dispatch. It chooses from the run-time values only when the checker could not tell. Choices are kept beside the tree, never written on it, because runs share the tree.

## Compiled once, shared by every run

A method body, an initializer, an expression or a flow is compiled on first use to JavaScript closures. No JavaScript source is generated: Apex numbers, nulls and stack traces are not JavaScript's.

- **A closure captures only what the source fixes.** The run arrives as arguments, the `Run` and the `Frame`; what the source and the loaded classes fix is the `Program`. A captured run value would leak into the next test.
- **Local variables are slots**, and how a statement ends is a number it returns, not an exception.
- **What depends on the loaded classes is kept with its `World`** and looked up again in another one. A `World` never points to a `Run`.
- **A cache is keyed by something replaced when its input changes**: a declaration, a describe, an array of rows, a world. A cache keyed by a name leaks between tests.
- **A Gap is raised when the code runs**, never while compiling, so unreached code cannot fail a run.
- **Behaviour lives in shared helpers** (`binaryOp`, `convert`, the save, the query engine), so a flow and Apex are counted and refused the same way.
- **Syntax trees and flow definitions are read-only** after they are read.

More than 6 workers did not finish sooner on 12 cores.

## Parsing is lazy and cached on disk

A class is parsed on first use of its declaration, and reachability reads only source text. Parsed files are kept one per entry, keyed by a hash of the parser, the file name and the source, so a change to the AST or its mapping invalidates all of them. AST nodes must survive a JSON round trip: no Maps, Sets, bigints or class instances. A file with a syntax error is not cached.

## A conformance run shares a runtime factory per case folder

A factory keeps one world of classes across its runtimes, which holds only where they all load from one project. Each case folder is its own project: a class of one folder, met under a shared factory, stays visible to the next folder's cases (a source class `SObjectType` took over the native name). Within a folder the cases share the natives, the built classes and their check, so a class of `cases/tests/` is checked once, not once per test case. Every class of the folder is loaded for every case: finding the ones a case needs would save little once each is checked once, and would miss a class named only at run time.

## `Blob.toPdf` is the org's file for plain text, and marked where it is not

The org's renderer refuses almost nothing, so most tests see only that there is a file. Napex makes a real PDF in one of three ways (cases encoding/022 to 028):

- **The org's own file**, byte for byte but for the dates and the ID, for text in `html`, `body`, `p`, `div` and `br`, with `page-break-before` and `page-break-after: always` as the only style. Size, wrapping and pages are the org's.
- **The text only**, for every other element or style: the same font and page, no styles, tables or images. Its size and number of pages are not the org's, though it breaks the page where an inline style or a class asks for it. The file says so where the org's names its library: `/Producer(Napex: the text only, not the layout of the org)`. It is no Gap, because a test of code that makes a PDF would then never run past it.
- **A Gap**, where the text itself would be lost (a character that Times lacks, in markup that names Arial Unicode MS, which the org puts in the file) or where the org fails (a break after an empty first block).

`PageReference.getContentAsPDF` is not part of this: a test method that calls it fails in the org.
