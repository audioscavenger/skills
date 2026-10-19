# Tasks and decision records in this repo

**Created:** 2026-10-19

## Layout

```
.agents/tasks/
├── .task_counter      last number created; never reused
├── todo/              open work, one file per task, numbered `NNNN-<slug>.md`
├── done/              finished work, same naming convention
└── adr/               architectural and agent-rule decisions, same numbering
```

## Numbering

- Tasks and ADRs share one sequence, starting at `0001` and strictly increasing.
- `.agents/tasks/.task_counter` holds the last number created. Every time a
  task is added, read the counter, increment by one, write it back, and use the
  new number. A number is never reused, even if its task is abandoned.
- Names are `NNNN-<short-kebab-slug>.md` where `NNNN` is the zero-padded counter
  value. `todo/` and `done/` live side by side so a task moves folders without
  changing its number; `adr/` keeps the same sequence so each decision record
  can be referenced by its task number.

## Referencing

`AGENTS.md` points at `.agents/tasks/adr/` for decisions and at
`.agents/tasks/todo/` for open work. Individual task files are referenced by
their number, e.g. "task 0012 created this file".

## Done-when

- `.task_counter` exists and matches the highest numbered task file.
- New tasks only go into `.agents/tasks/todo/`; completed ones move to
  `.agents/tasks/done/`, never re-created under a new number.
- ADR records live in `.agents/tasks/adr/` and are worded for an agent reading
  them, not as changelog entries or action items.