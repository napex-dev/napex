# The heap is approximated from sizes measured in an org

## Context

`Limits.getHeapSize()` reported 0, so code that guards its own memory never ran that path, and a test that held too much passed. The org's sizes are stable: the same code gives the same bytes in every scratch org (API 68.0).

## Decision

The heap is an **Approximated limit**, the named exception to "Recording or Gap". What a run can reach is walked and added up with measured sizes: a reference 4, an object or collection 4 plus its references, a String its length, a shared value once. A type without a measured size counts 24 bytes and is no Gap.

Walking is dear, so allocations are added up cheaply and the walk comes when `getHeapSize()` is read, when the last size plus the allocations since reaches the limit, when the outermost code of the test ends, and when a job that may be over the limit ends. A size that is let go again between two walks is not seen: near the limit they are 1 MB of allocations apart, above it half of what is held.

`--heap warn` (default) keeps the test's result and warns with its highest size over the limit. `--heap strict` throws where the org throws. `--heap off` counts nothing and `getHeapSize()` gives 0.

The org does not throw at the limit. It looks after every 50 MiB of allocations, and throws when what is held then is over 10,000,000 bytes, or 25,000,000 in an async job (case tests/Tst_HeapLimit). A test that holds 24 MB and allocates little else passes in the org, so it passes under `strict` too, with the warning. `Test.startTest` does not start the count afresh. A job sees what the statics of the test hold, and has 50 MiB of its own.

## How near it is

The sizes came from small scripts of one type each (cases limits/025, limits/027). Code of two public projects that did not set them, Napex against the org, in bytes:

| Code | Org | Napex |
| --- | --- | --- |
| Portwood: XML text | 3,219 | 3,209 |
| Portwood: XML to HTML | 6,558 | 5,747 |
| Portwood: tag modifiers | 3,537 | 3,308 |
| Portwood: untyped records | 4,167 | 3,919 |
| Portwood: chart buckets | 3,052 | 1,840 (miss, 40%) |
| Portwood: query clauses | 2,582 | 2,222 |
| Portwood: decoded text | 2,062 | 2,044 |
| Portwood: untyped JSON | 2,069 | 2,036 |
| NPSP: query strings | 3,182 | 2,948 |
| NPSP: query builders | 3,922 | 4,326 |
| NPSP: 200 Contacts | 13,433 | 13,184 |
| NPSP: sorted Contacts | 569 | 112 (miss, 80%) |
| NPSP: deep clone | 13,193 | 13,184 |
| NPSP: grouped in a Map | 1,724 | 1,714 |
| NPSP: JSON round trip | 16,854 | 13,184 |

13 of 15 are within 25%. The misses are small in bytes, 1,212 and 457. An earlier round over other code of the same projects showed two measured rules that were not built yet, the boxed Decimal and the Integer counted each time; the sizes did not change after the table's run. Tuning stops here.

Known to be off: a class's first use costs the org some hundred bytes more, and a describe map holds 4 bytes an entry there and 8 here.

## Consequences

A new native class that holds text or values gives its size in `heapSize`, or it counts 24 bytes. The number in an exception or warning is not the org's, so a check compares `Apex heap size too large: <bytes>`.

## In the code

- `packages/apex/interpreter/src/run/heap-meter.ts`, `ORG_MEASURES_AFTER`: The 50 MiB of allocations after which the org looks at what is held. It counts on from the held size.
- `packages/apex/interpreter/src/run/heap-meter.ts`, `HeapMeter.plan`: Under the limit no walk is needed: what is held is at most the last size plus what was allocated since. Walking every 1 MB made NPSP 6% slower.
- `packages/apex/interpreter/src/run/heap-meter.ts`, `HeapMeter.read`: After 1000 reads only every 100th walks, or a loop over `getHeapSize()` would walk each time; the others give the last size. 100,000 reads without growth are a Gap.
- `packages/apex/interpreter/src/run/run.ts`, `Run.allocate`: The exception leaves out the innermost frame, as the org's trace does. No `catch` takes it and no `finally` runs (case limits/026).
- `packages/apex/interpreter/src/run/run.ts`, `Run.enter`: The held frames are a list of their own: the call stack hides the caller's frames in a job, and the org still counts what they hold.
- `packages/apex/interpreter/src/run/heap-size.ts`, `HeapWalk.hold`: An Integer and a Boolean count each time they are held. The org makes a new one for each evaluated literal, while Napex shares it.
- `packages/apex/interpreter/src/run/heap-size.ts`, `heapSize`: A variable of a block that has ended still counts until its place is used again, as in the org (case limits/027).
- `packages/apex/interpreter/src/run/heap-size.ts`, `readable`: A value of the seed data that stops with a Gap when code reads it counts 0: measuring is not reading.
- `packages/apex/values/src/collections/collections.ts`, `boxing`: A Decimal in a collection of Object takes 40 bytes more.
- `packages/apex/classes/src/json/json-typed.ts`, `keyOf`: Untyped JSON shares one String for each key of a parse.
