# ADR 0004: Project meta-structure (ADRs, tasks, tests)

**Status:** Accepted
**Date:** 2026-10-19

## Context

ADR 0003 (restructure for solo engineering) is out of date. Breaking changes
to the project's meta-structure have made its details obsolete, and its
"Considered options" section is deprecated (see ADR 0003 section header).
This ADR records the current practices that supersede it.

The repo is a personal tool repo (not a product) with three active buckets
(`tools/`, `productivity/`, `operations/`) plus plugin infra and workflow
scripts. Decisions and local work must be findable and permanent, while
tasks remain disposable.

## Decision

**ADRs live at `docs/adr/`.** They are committed, strictly sequential
(`0001`, `0002`, `0003`, `0004`...), each with `Status:` and `Date:` headers,
worded for an agent reading them. ADRs never reference task numbers (tasks are
local and may vanish); they stand alone.

**All meta-tasks live at `.agents/jira/` root.** Flat folder, one file per
open task (`NNNN-<slug>.md`), stored in git (the folder is tracked, so open
work survives across checkouts).
No `todo/` or `done/` subfolders. A completed task is logged to `CHANGELOG.md`
and deleted. Numbers are sequential (`max(existing) + 1`); there is no counter
file.

**No counter file exists.** The sequence is purely positional, computed from
existing filenames. This avoids lost-state risk when the folder is discarded.

**Tests must be maintained as skills are added.** Skill test files use the
name pattern `skill-<subject>.test.js`. The `test/` directory holds
`repo-consistency.test.js` (sequential ADR numbering, Status/Date headers,
no task references in ADR content) and per-skill tests. As new skills join the
project, their tests are added here rather than deferred.

**Cross-reference direction (unchanged from ADR 0003).** A task may record its motivating ADR (e.g. `ADR 0003`). An ADR never references a task number.

## Consequences

- Adding a skill requires two edits (`plugin.json` skills array and `README.md`)
  plus optionally running `scripts/link-skills.sh`; if the skill has behavior
  worth explaining, a `docs/<bucket>/<skill>.md` page is created on demand.
- ADR 0003's "Considered options" format is deprecated; future ADRs omit it.
- The `.agents/jira/` folder is the owner's task tracker and is stored in
  git, so open work travels with clones; completed work survives in
  `CHANGELOG.md`.
- `npm test` runs `node --test` across `test/*.test.js`; new skills must add
  coverage rather than leaving gaps.
- No counter file is tracked; numbering drift is prevented by the
  sequential-file convention and by `repo-consistency.test.js`.
