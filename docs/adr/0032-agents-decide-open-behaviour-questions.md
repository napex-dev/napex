# Agents decide open behaviour questions

Napex is a local Apex runtime for day-to-day development that behaves roughly like the user's org. Its yardsticks are suites run in full: **Nebula Logger**, **SOQL Lib** and **DML Lib**, and any project a contributor has at hand. They should pass locally wherever they pass in an org.

Design questions no longer wait for the user. An agent that meets one decides it, writes the decision on the issue (and in an ADR when it changes a rule), and builds it. The order of authority:

1. **A recording** from a scratch org (docs/adr/0001, docs/adr/0022) where one can be made. It still wins.
2. **Salesforce's public documentation** (`napex docs`, docs/adr/0048), where it states the behaviour, including what no scratch org can show: managed-package code, machine values, the running user's org setup, platform data that exists only in a real org.
3. **The agent's judgment**, when none of the above speaks: pick what makes the suites behave as they do in an org, and say so on the issue.

`ready-for-human` is kept only for work that needs the user's hands: a login, a paid feature, a purchase, a decision about a private org's data. Everything else that used to wait there, including "needs grilling", is `ready-for-agent`.

## Considered options

- **Keep design decisions with the user.** Rejected: the user wants a working runtime, not a queue of questions, and most of these questions have an answer in an org or in the documentation.
- **Every unrecordable behaviour stays a Gap (the strict reading of docs/adr/0022).** Rejected for behaviour the documentation states or judgment can settle: a Gap stops the method, and the suites stall on values nobody can record (machine values, docs/adr/0031, is the first case).

## Consequences

- docs/adr/0022 stands for anything a scratch org can record. A behaviour taken from the documentation or from judgment names its source in the plugin's first-line comment or the behaviour table, so a later recording can replace it.
- Existing `ready-for-human` issues are decided and relabelled `ready-for-agent`.
