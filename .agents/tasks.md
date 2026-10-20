# Local task tracking (jira)

**Created:** 2026-10-19

This repo uses a local, gitignored folder as its private task tracker. It
lives at `.agents/jira/` and is **never committed**. Think of it as a
local Jira that vanishes when the clone is discarded.

## Layout

```
.agents/jira/
└── NNNN-<slug>.md     open tasks, flat, one file per task
```

There are no `todo/` or `done/` subfolders. A completed task is logged to
`CHANGELOG.md` and then **deleted**. The folder holds only open work.

## Numbering

- Tasks and ADRs have **separate, strictly sequential** number sequences.
- Task numbers: `0001`, `0002`... assigned in creation order.
- ADR numbers: `0001`, `0002`... in `docs/adr/`.
- No counter file is tracked; the next number is `max(existing) + 1`.

## Referencing ADRs from tasks

When a task is driven by an ADR, the task file may include a line:

```
ADR: 0001
```

The reverse direction **does not exist**: ADRs never reference task numbers.
Tasks are local and can be lost; ADRs are permanent and must stand alone.

## Task file template

```markdown
# Task NNNN: <short title>

**Status:** Not started (or Done / In progress / Blocked)
**Date:** YYYY-MM-DD

## Context
What triggered this work.

## Goal
What done looks like.

## Notes
Anything else.
```

## Cleanup

When the work is complete:
1. Add the outcome to `CHANGELOG.md` (use the `changelog` skill).
2. Delete the task file from `.agents/jira/`.

That is the only record of the task that survives.