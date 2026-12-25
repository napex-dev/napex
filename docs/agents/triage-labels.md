# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Needs the user's hands: a login, a paid feature, a purchase, a private org's data |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

## Design questions are not `ready-for-human`

An issue that needs a design decision or a grilling is `ready-for-agent`. The agent decides it, writes the decision on the issue, and builds it. What the org does is not a design question: record it, or raise a Gap (docs/explanation/design/principles.md).

Edit the right-hand column to match whatever vocabulary you actually use.
