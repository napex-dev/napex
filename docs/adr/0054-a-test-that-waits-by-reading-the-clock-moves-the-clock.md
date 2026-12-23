# A test that waits by reading the clock moves the clock

Apex has no sleep, so a test that needs time to pass reads the clock in a loop: `while (System.now().getTime() < end) {}`. NPSP's two PerfLogger test classes do so for a second at a time and spent 13 seconds of processor time on it, more than any other class.

The runs of a process have one clock, `nowMs` in `plugin-api/src/clock.ts`. It is the machine's until one test method has read it 10,000 times through `System.now`, `Datetime.now` or `System.currentTimeMillis`. From there each further read by that method moves the clock one millisecond ahead, so a wait of a second ends after a thousand reads more.

- **Everything reads the one clock**: audit fields, `TODAY()` in formulas, date literals in SOQL, `$Flow.CurrentDateTime`, scheduled jobs. A record is never older than the time Apex read before it was saved.
- **The clock is never set back**, so time runs one way for the test methods after it too. They see a time some seconds ahead of the machine's.
- **Only in tests.** An anonymous script and a component preview read the machine's clock.

## Considered options

- **Waiting the time out.** It is what the org does, and it is the only thing these tests did for 13 seconds.
- **A clock that moves with every read.** Rejected: two reads one after the other give the same time in the org most of the time, and tests compare them.
- **A clock that stands still during a test.** Rejected: a test that waits would never end.

## Consequences

- Code that asks for the time in `stdlib` or `runtime` calls `nowMs()`, never `Date.now()`.
- A test method that reads the clock more than 10,000 times for another reason sees time pass faster than it does.
