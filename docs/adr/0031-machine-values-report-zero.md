# Machine values report 0: Napex does not approximate what only the org's hardware counts

`Limits.getCpuTime()` and `Limits.getHeapSize()` return **machine values**: numbers that only the org's own hardware counts. Napex's machine is different hardware running a different runtime, so anything it measured or estimated would be a number that looks like the org's but isn't. A local run reports `0` for both, every time.

`0` keeps the only promises the org makes about these values: never negative, never above the limit (`getLimitCpuTime`, `getLimitHeapSize`), and never decreasing across reads in one transaction. Code that logs the values (Nebula Logger reads both on every entry) runs. A budget check such as `if (Limits.getCpuTime() > Limits.getLimitCpuTime() * 0.8)` never fires, the same as on an org with time to spare.

This is a narrow exception to ADR 0022 ("modelled and recorded, never stubbed"). The org's own value changes from run to run, so no recording can pin it. The conformance case records the promises above and the limit values, and those are recorded like any other member. The limits are recorded values: CPU 10,000 ms sync and 60,000 ms async, heap 10,000,000 bytes sync and 25,000,000 async (cases limits/015, tests/Tst_LimitsAsync), through the same async switch as `getLimitQueries`.

Only these two getters are machine values today. The wall clock (`System.currentTimeMillis`, `Datetime.now`) is not one: Napex runs the real clock. A future member counted only by org hardware follows this rule.

## Considered options

- **Measure the process's CPU time and memory.** Rejected: the result differs between runs and machines, so tests become flaky, and it does not match the org's numbers anyway.
- **A deterministic estimate (e.g. statements executed × a constant, or the size of live objects).** Rejected: it invents precision Napex doesn't have, and the heap version would need size accounting across the whole interpreter.
- **Keep them as Gaps.** Rejected: 689 methods in the gap census stopped on them, mostly through Nebula Logger, which only logs them.
- **Print a notice on the first read in a run.** Rejected: Nebula reads them on every log entry, so the notice would turn into noise.

## Consequences

- A test that asserts on a machine value (`Assert.isTrue(Limits.getCpuTime() > 0)`, or a test that expects a CPU-budget path to fire) fails as a plain assertion failure. It gets no special hint, and it is not reported as a Gap.
- Two NPSP tests are known failures for this reason: `ERR_Notifier_TEST.shouldNotEmailErrorsWithHeapLimit` and `ERR_Notifier_TEST.shouldNotPostErrorsToChatterWithHeapLimit`. They set the limit to the current heap size plus one byte and expect the next read to be over it. A value that grew on each read would pass them, but it would be made up, so the getter stays at `0`.
