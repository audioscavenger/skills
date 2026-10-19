# Triage Labels

**Created:** 2026-10-19

This repo uses five canonical triage roles. This file maps those roles to the actual label strings used in this repo's Gitea issue tracker.

| Label in this repo | Label in Gitea tracker | Meaning                                  |
| ------------------ | ---------------------- | ---------------------------------------- |
| `needs-triage`     | `needs-triage`         | Maintainer needs to evaluate this issue  |
| `needs-info`       | `needs-info`           | Waiting on reporter for more information |
| `ready-for-agent`  | `ready-for-agent`      | Fully specified, ready for an AFK agent  |
| `ready-for-human`  | `ready-for-human`      | Requires human implementation            |
| `wontfix`          | `wontfix`              | Will not be actioned                     |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

Judge every issue against [`SCOPE.md`](../SCOPE.md) before picking a state. Rejections close as "not planned".