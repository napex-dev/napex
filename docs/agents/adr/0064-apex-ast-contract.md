# The Apex AST is our own, and its fields follow fixed conventions

## Context

The checker and runtime read the AST and never apex-parser's parse tree.

## Decision

Array syntax is mapped to List, annotation parameter names are lower case, a null return type means void and a null accessor body means an automatic accessor. Declaration order is kept where it decides run order or output. Unmapped constructs become Unsupported nodes that fail when run.

## Consequences

These conventions cannot be read from the TypeScript types, so the mapper, checker and runtime must keep them together.

## In the code

- `packages/apex/parser/src/ast.ts`, `TypeRef.args`: Type arguments. Array syntax is mapped to List: `Integer[]` is `List<Integer>`.
- `packages/apex/parser/src/ast.ts`, `Annotation.params`: `@IsTest(SeeAllData=true)`: values by lowercase name, as written, string quotes removed.
- `packages/apex/parser/src/ast.ts`, `ClassDecl`: A class, interface or enum. Interfaces have only bodiless methods; enums only constants.
- `packages/apex/parser/src/ast.ts`, `ClassDecl.implements`: Interfaces a class implements, or that an interface extends.
- `packages/apex/parser/src/ast.ts`, `ClassDecl.enumConstants`: An enum's constants, in ordinal order.
- `packages/apex/parser/src/ast.ts`, `ClassDecl.fields`: Fields in declaration order (also the order `System.debug` prints them in).
- `packages/apex/parser/src/ast.ts`, `ClassDecl.initializers`: Field initializers and initializer blocks, in source order; they run in this order.
- `packages/apex/parser/src/ast.ts`, `ClassDecl.unsupported`: Members we cannot run yet: using the class fails loudly.
- `packages/apex/parser/src/ast.ts`, `PropertyDecl`: `T name { get; set; }`. An accessor with a null body is automatic.
- `packages/apex/parser/src/ast.ts`, `PropertyDecl.nameLine`: The line of the name, where `loc` is the start of the declaration; so on every `nameLine`.
- `packages/apex/parser/src/ast.ts`, `MethodDecl.returnType`: null means void.
- `packages/apex/parser/src/ast.ts`, `AnonymousUnit`: An anonymous Apex script: statements run in order, methods are hoisted.
- `packages/apex/parser/src/ast.ts`, `TriggerDecl`: A .trigger file. Its body runs as anonymous Apex does: members declared in it are the body's own, and a field declaration is a local variable.
- `packages/apex/parser/src/ast.ts`, `DmlStmt.value`: The record or records; for merge, the master record.
- `packages/apex/parser/src/ast.ts`, `RunAsStmt`: `System.runAs(user) { ... }`: the block runs as the user. The arguments as written, so the checker can reject a wrong count.
- `packages/apex/parser/src/ast.ts`, `WhenClause.typed`: `when Account a`: matches a value of that type and binds it to `a` in the body; `values` is empty.
- `packages/apex/parser/src/ast.ts`, `Unsupported`: A construct the mapper recognises but the runtime does not support yet. Executing or evaluating it raises `not implemented: <feature>`.
- `packages/apex/parser/src/ast.ts`, `Literal.value`: Source text for numbers (without L/D suffix), decoded text for strings.
- `packages/apex/parser/src/ast.ts`, `BITWISE_OPS`: The bitwise binary operators: the one list the mapper, checker and runtime share.
- `packages/apex/parser/src/ast.ts`, `SHIFT_OPS`: The shift operators among the bitwise ones: the result keeps the left operand's type.
- `packages/apex/parser/src/ast.ts`, `SuperExpr`: `super`, valid only as the target of a method call: `super.name()`.
- `packages/apex/parser/src/ast.ts`, `NewExpr`: `new T(args)`, or a collection creator: `new List<T>{a, b}`, `new T[]{a, b}`, `new Map<K, V>{k => v}`, `new T[n]`. Array creators have type `List<T>`.
- `packages/apex/parser/src/ast.ts`, `CtorCallExpr`: `this(args)` or `super(args)` as the first statement of a constructor.
