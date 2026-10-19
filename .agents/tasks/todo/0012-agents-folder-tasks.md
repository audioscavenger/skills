# Unify tasks and decision records under `.agents/`, with a task counter

Status: not started.

## Context

Two numbering schemes exist and collide: development tasks in
`.agents/tasks/todo/` and `.agents/tasks/done/` (0001-0005) and decision
records in `docs/adr/` (0001-0002). The user wants one sequence under
`.agents/`, and a counter file so a number is never reused.

## Goal

All development tasks and decision records live under
`.agents/tasks/{todo,done}/`, share one number sequence, and the counter and
naming rules are documented in a new file under `.agents/` referenced by
`AGENTS.md`.

## Tasks

- [ ] Renumber the two `docs/adr/` records to 0006 and 0007 and move them to
  `.agents/tasks/todo/` (subject to task 0008's decision on ADRs).
- [ ] Create `.agents/tasks/.task_counter` holding the last number created
  (currently 0012); increment it every time a task is added, and never reuse a
  number.
- [ ] Write `.agents/tasks/README.md` (name to confirm) describing the counter,
  the numbering mechanism, and the task naming convention.
- [ ] Reference that file from `AGENTS.md`.
- [ ] Fix references to `docs/adr/` elsewhere (`AGENTS.md`, `GLOSSARY.md`,
  `docs/agents/domain.md`).

## Notes

- Blocking: 0008 decides whether ADRs survive as records, which changes what
  gets moved here.
- The numbering typo to fix: the release/publish task was originally written as
  a second 0010 and is filed as 0011.
