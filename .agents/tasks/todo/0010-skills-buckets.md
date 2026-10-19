# Reduce `skills/` to three buckets: operations, productivity, tools

Status: not started.

## Context

`skills/` currently holds five bucket folders: `engineering/`,
`in-progress/`, `operations/`, `productivity/`, `tools/`. The user wants only
three: **operations**, **productivity**, **tools**. The `engineering/` and
`in-progress/` flows are dropped entirely. `changelog` currently lives in
`in-progress/` and has to land somewhere.

## Goal

`skills/` holds exactly three buckets, no reference to `engineering/`,
`in-progress/`, or `.out-of-scope/` survives anywhere in the project, and the
`changelog` skill has a new home.

## Tasks

- [x] Decide where `changelog` goes (operations or productivity or tools) and
  move it. -> productivity
- [x] Delete the `engineering/` bucket and `in-progress/` bucket.
- [x] Keep `operations/`, `productivity/`, `tools/`.
- [x] Scan the whole project for references to `engineering` and `in-progress`
  (rules, `README.md`, `plugin.json`, `package.json`, `scripts/link-skills.sh`,
  `.agents/*`, tasks) and remove them. Done for live files; CHANGELOG and
  `tasks/done/` records keep theirs as history.
- [x] Scan the whole project for `.out-of-scope` references and remove them.
- [x] Re-run `scripts/link-skills.sh` after the moves.

## Notes

- Upstream-template leftovers `misc/` and `deprecated/` are mentioned in
  `.agents/repo-rules.md` and `scripts/link-skills.sh` but do not exist on
  disk: decide with the user whether they stay described.
