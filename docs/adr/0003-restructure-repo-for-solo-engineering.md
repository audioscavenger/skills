# ADR 0003: Restructure the repo for solo engineering

**Status:** Accepted
**Date:** 2026-10-19

The release instructions are historical. Since 2026-12-18, releases use local checks and Gitea MCP `release_write`.

## Context

Three structural problems with this repo needed fixing:

1. **`docs/` was three unrelated things** - skill pages, decision records, and
   agent rules - which made its purpose perpetually hard to pin down. Each tenant
   existed in its own folder, so any restructure fractured the layout again.
2. **The bucket model didn't match reality.** `engineering/` and
   `productivity/` came from an upstream template and were empty; `in-progress/`
   held only `changelog`; real tooling lived under `tools/`. Three buckets
   (`operations/`, `productivity/`, `tools/`) had no reference to them anywhere.
3. **Tasks, decisions, and mechanism lived mixed together** under `.agents/tasks/`,
   with a counter file holding a numbering sequence that nothing enforced and no
   relationship contract between ADRs and tasks.

## Decision

**Bucket names.** Retire `engineering/` entirely (it came from another repo and
was never used here). Keep `tools/`, `productivity/`, and add `operations/` for
guardrail/validation skills. Drop `in-progress/`, `misc/`, and `deprecated/` as
branches of the buckets, unless a skill genuinely needs temporary sandboxed
storage. Three buckets only.

**ADRs.** Resurrect `docs/adr/` as the permanent, committed home for architectural
and agent-rule decisions. ADRs are strictly sequential (`0001`, `0002`, ...), each
with `Status:` and `Date:` headers, and worded for an agent reading them rather
than as changelog entries. They carry a Context/Decision/Considered options/Consequences
frame. Two existing decisions became `0001` (settings in config.json only) and
`0002` (captions only, never transcribe audio).

**Tasks.** Move the local task tracker to `.agents/jira/`, a flat gitignored folder
(`.`gitignore`ignores`.agents/jira/`). Tasks are never committed; a completed task
is logged to `CHANGELOG.md`and then deleted. No`todo/`or`done/` subfolders -
a completed task is deleted, not relocated. No counter file is tracked; numbers
are assigned sequentially (`max(existing) + 1`), and the next available number
follows the strict sequence. ADRs and tasks have separate sequences.

**Cross-reference direction.** A task may name the ADR that motivates it, on a
line of the form `ADR:` followed by the ADR's number. An ADR **never references
a task number** - tasks are local and may be lost, so ADRs must stand alone.
See `.agents/repo-rules.md` for the rule and `.agents/tasks.md` for the
mechanic.

**Test naming.** Skill test files are named `skill-<subject>.test.js` to make clear
they cover a skill's behaviour, not the tool itself.

## Consequences

- The bucket layout is stable: adding a skill means two edits (plugin manifest +
  one README line) plus optionally running `link-skills.sh`.
- ADRs are permanent and self-contained. A drift between an ADR and its task is
  now expected; the ADR records the _why_, the task records the _how_, and never
  the reverse.
- The `docs/` folder does not exist. A docs page per skill is created on demand
  when the skill's `SKILL.md` cannot carry the explanation. Agent rules live in
  `.agents/`: `issue-tracker.md`, `triage-labels.md`, `domain.md`.
- Versioning separates two things: ordinary commits bump the patch digit only
  (`1.5.0`); releases are tags (`v1.6.0`) that trigger `.github/workflows/release.yml`,
  which syncs manifests and presents a Gitea release. Commits publish nothing.
- Test suite coverage: `npm test` runs `node --test` across `test/*.test.js`,
  covering yt-transcript config, skill CLI, skill config, and repo consistency.

## Considered options (Deprecated)

> **Note:** The "Considered options" section format is deprecated. See ADR 0004.

- **Keep `docs/agents/`.** It carried reusable rules (`domain.md`, `issue-tracker.md`,
  `triage-labels.md`) inherited from Matt's upstream template. Those files mostly
  describe skills not in this repo, and the issues they describe are still handled
  via `gt` directly. Moving them to `.agents/` keeps them reachable by agents
  without resurrecting a `docs/` folder.
- **Keep `todo/` and `done/` subfolders under the task tracker.** They caused
  git history pollution (each move = a commit for logistics), merge conflicts, and
  poor visibility. A completed task is logged and deleted. Flat is the right call.
- **Track a counter file under `.agents/tasks/.task_counter`.** It is local
  state that can be lost if the folder is discarded. Without backups, a lost
  counter risks duplicate numbering. The rule is simple: the next number is
  `max(existing) + 1`, taking the highest existing file number as the ceiling.
  No counter file is kept; the sequence is purely positional.
