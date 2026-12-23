# Security

**Report a vulnerability in private**, through [GitHub's report form](https://github.com/napex-dev/napex/security/advisories/new). Do not open an issue for it.

Say which version you use, what an attacker can do, and how to see it happen. Leave out data from a real org.

Only the latest version on npm gets fixes.

## What to know

- Napex runs the code of the project it is started in. Treat an unknown project as you would any program.
- `napex preview` listens on `127.0.0.1` only, and refuses requests from other sites. A way around that is a vulnerability.
- `napex check --fetch-missing` and `napex package add` use the logins of your Salesforce CLI. Napex stores none.
