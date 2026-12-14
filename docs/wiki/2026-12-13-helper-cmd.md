# 2026-12-13 decisions: helper.cmd, issues #74 to #86

## Context

On 2026-12-13 a wayfinder session ended in a spec on the tracker: issue #74,
`helper.cmd: one entry point for skills, links and repo wiring`, broken into
twelve tickets #75 to #86, all `ready-for-agent`. The spec is the authority;
this page records why the decisions were made and what was ruled out. It does
not restate issue bodies and does not claim that any ticket is complete.

- #74: https://gitea.derewonko.com/audioscavenger/skills/issues/74

## Decisions recorded on 2026-12-13

- One entry point (issue #74): decided that the out-of-tree sync batch script
  beside the clones is replaced by `helper.cmd` at this repository's root, so
  the installer travels with the skills it installs. Every machine path moves
  into an uncommitted machine file, `helper_custom.cmd`, created once on first
  launch and never rewritten.

- One destination, no mirror (issue #74): decided that skills are linked into a
  single global skills directory, chosen at first launch and then owned by the
  user. No copy is mirrored into a second harness directory. The proposal was
  the first existing of the agents directory, the OpenCode directory and the
  Claude directory, with the agents directory created when none exists.

- Windows link mechanics (issue #74): decided that links are made with
  `mklink /D`, falling back to a directory junction when the link privilege is
  refused, and verified through the reparse point rather than through the
  existence of the target path. A copied directory passes an existence check
  and fails this one. Busybox is not assumed to be present.

- No `npx skills` integration (issue #74): decided that the helper adopts the
  skills CLI's canonical global directory as its default destination and
  otherwise does not call it. The lock file the CLI writes was deleted because
  nothing in this repository read it.

- Per-repository work is pointers (issue #74): decided that wiring a repository
  writes the marked AGENTS.md section, copies the principles document, copies
  the two agent files from the cursor-plugins clone's pstack agents folder,
  creates an empty agent skills folder, and copies no skill. For each skill
  installed in the destination, the same-named entry in the wired repository's
  agent skills folder is deleted; a skill that lives only there is left alone.

- Repository picker (issue #74): decided that one repository is wired per run,
  that the list contains only folders holding a git directory, that a
  repository not on its default branch is refused, and that names to skip live
  in the machine file rather than in the script.

- `helper.sh` (issues #74, #77): decided that the POSIX link script moves to
  the repository root and is not extended. It keeps the README route for agents
  with no plugin manager, on Unix only.

- Fork rebase is user run (issue #84): corrected on 2026-12-13 that the rebase
  of the upstream skill fork is performed when the user runs the helper, at
  most once per calendar day through a date stamp, and that no scheduled task
  or background job is created for it. The word "daily" describes a frequency
  guard, not a scheduler.

- One master document (issues #74, #85): decided that the principles document
  is the only description of phases and agent routing, that the older phase
  document is deleted with its two AGENTS.md pointers, and that the copied
  principles document carries the machine's destination substituted into its
  pstack path at copy time.

## Corrections to earlier claims

- On 2026-12-13 this session first claimed that OpenCode does not read
  `~/.agents/skills`. That was wrong. The OpenCode discovery documentation
  lists `~/.claude/skills` and `~/.agents/skills` as global compatibility
  sources beside `~/.config/opencode/skills`, with `~/.config/opencode/skills`
  winning, then `~/.agents/skills`, then `~/.claude/skills`. Claude Code's own
  documentation lists only `~/.claude/skills` for personal scope, which is why
  the choice of destination is a real choice and not a formality.

- On 2026-12-13 this session also claimed that `msdos-craft` was not loadable
  by any agent. That was wrong: this repository's `.agents/skills/` is a
  project skill source and already carried all eight craft skills. What a
  subagent lacks is not the skill but the instruction to read it, because a
  fresh context does not load one on its own. Coder briefs now name the craft
  skill path and require a citation of one rule that changed a decision.

## Implementation record (2026-12-14)

- All twelve tickets (#75 to #86) closed on 2026-12-14. Commits run from `4ca56b9` through `b0a70c2` on branch `skills-helper`.
- Layout amended on 2026-12-14, on the maintainer's instruction: batch files never sit beside the JavaScript. Actions live in `scripts/helper/` and the cmd helpers in `lib/helper/`; `lib/` keeps only the Markdown templates. The machine-file template was deleted because the wizard writes that file inline. Commit `b0a70c2`.
- Defects that only running found, each now encoded where it cannot repeat: `if exist "dir\NUL"` is false for a real directory on Windows 10 19044, so directory guards use a trailing backslash (added to `skills/msdos-craft/SKILL.md`, commit `a387e84`); a literal `)` inside echoed text closes a block early; moving an action script one level deeper silently broke its `pushd "%~dp0.."`; and `set /p` at end of input loops a menu forever, so every prompt now exits on an empty answer.
- Every subagent PASS in this effort needed checking against artifacts. Three were false in ways a report could not show: an empty sandbox, a library whose labels the caller could not reach, and a test that never ran to completion.

## Not decided

- A purge or remove-all action across destinations.
- Unattended runs of the helper, or any policy for a repository checked out on
  a feature branch.
- Whether `helper.sh` ever grows the Windows helper's features.

## Superseded

- None recorded as of 2026-12-13.
