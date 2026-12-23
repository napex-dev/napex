# Run Apex tests without an org

Yes, you can run Apex tests without a Salesforce org. Napex is an open-source command that runs them on your own machine, with SOQL, DML, triggers and flows in memory. Salesforce's own CLI cannot: `sf apex run test` starts the tests in an org.

```sh
npm install -g @napex/cli
napex test --all
```

## Local or in an org

| | Napex | `sf apex run test` |
| --- | --- | --- |
| Where tests run | On your machine or CI runner | In a sandbox, scratch org or other org |
| Login | None | An authorized org |
| Deploy first | No | Yes |
| Data | An empty database for each test | The org's, hidden from tests unless `SeeAllData=true` |
| Platform features | [Most, not all](../reference/compatibility.md) | All |
| Decides a release | No | Yes |

## When to run locally

- While you write code, to see a test fail and pass without a deploy.
- When an [AI agent writes the code](../how-to/tdd-with-an-agent.md) and has to check itself.
- On [every pull request](../how-to/run-in-ci.md), with no org to log in to.

## When you still need an org

- Before a release. Salesforce runs the tests that count towards a production deploy.
- For what Napex [has not built yet](../reference/compatibility.md#not-built-yet), such as approval processes.
- For the hidden code of managed packages, which Napex replaces with [stubs or your own fakes](../how-to/fake-a-managed-package.md).

## Can you trust a local result?

Napex is compared with recordings from real scratch orgs, and [Compatibility](../reference/compatibility.md) has the current score and every known difference. A missing feature normally stops the test with `not implemented`. [A few automations](../reference/compatibility.md#not-built-yet) are skipped without a message.

Napex is pre-alpha. Use it for fast feedback, and an org for the final word.
