# Decide what `docs/` is for, and whether the ADR flow stays

Status: not started. Decision task: grill the user before moving a single file.

## Context

`docs/` hosts three unrelated things today, which is why its purpose keeps
being re-litigated:

- **Skill docs pages** - `docs/tools/yt-transcript.md`. The user finds these
  redundant with the skill's own `SKILL.md`, and only one exists.
- **Decision records** - `docs/adr/0001-config-json-only-no-environment-variables.md`
  and `docs/adr/0002-captions-only-never-transcribe-audio.md`.
- **Agent rules** - `docs/agents/domain.md`, `issue-tracker.md`,
  `triage-labels.md`. Inherited from the upstream template; they mostly
  describe skills (`triage`, `to-spec`, `to-tickets`, `wayfinder`) that this
  repo does not contain.

The user works alone: nobody else files tickets, applies labels, or reads
ADRs. Any process here has to earn its place against that.

## Goal

Define, once and for all, what `docs/` is for, write that definition down as a
rule, and relocate or delete whatever does not match it.

## Tasks

- [ ] Grill the user on the three tenants separately (docs pages, ADRs,
  `docs/agents/`) and decide, for each, whether it stays in `docs/`, moves
  elsewhere, or is deleted.
- [ ] Decide whether this repo needs an ADR flow at all; if not, say where the
  two existing decisions live instead.
- [ ] Write the `docs/` purpose as a rule in `AGENTS.md` or `.agents/`.
- [ ] Move, rename, or delete files to match; fix every reference
  (`AGENTS.md`, `GLOSSARY.md`, `README.md`, `.agents/*`).
- [ ] Hand the resulting file moves to task 0012 if ADRs become tasks.

## Notes

- Blocking: task 0012 renumbers the ADRs to 0006/0007 and moves them under
  `.agents/tasks/`, which is only correct if this task decides ADRs survive.
