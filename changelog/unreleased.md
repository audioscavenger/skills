---
title: Proof gates and comment ratchet
---

## App

### New

- Wire comment gates into npm run check, add principles sync guard
- Comment ratchet gate with frozen baseline
- Extract link helper and implement dependency links manager
- Table over SKILLS_DEST with link install and removal
- Add helper.cmd skeleton and first-launch wizard with action stubs
- Register msdos-craft and fix its frontmatter

### Improvements

- Batch files under scripts/helper and lib/helper, prompt EOF guards, sandbox test
- Move link-skills.sh to root as helper.sh

### Fixes

- Batch placement check walks tracked files, not gitignored machine files
- Helper sandbox wiring refusal on non-default branch
- Correct checks docs drift, guard commands
- Store AGENTS.md as a regular file (100644) instead of a symlink; drop the CI skip workaround
- Skip symlinks in the retired-paths walk so Linux CI does not read a broken AGENTS.md link
- Apply the review fixes that had been reverted: ignore the machine file, resolve the craft skill contradiction, substitute the destination in the AGENTS.md section, quote root lists
- Validate blank vars in wire.cmd, quote numeric compares and root loops
- Stay silent on launch when the fork path is unconfigured
- Stage the gitmodules removal so a wired repo ends clean
- Directory tests that work on this Windows build, inline link ops, drop the unreachable _link library
- Balance the picker block, make rewiring idempotent, normalize the destination path
- Suppress date utility output, update menu labels, and check sibling existence for wizard proposals
- Point the vendored principles document at the destination

### Misc

- Prettier reflow and wording tweaks in repo-rules
- Proof bundle, comment ratchet, repeat-to-rule in principles
- updated helper scripts myself
- Engineering Principles, Coder Routing & Stack Craft UPDATED
- Encode retro fixes: shared-tree rules, subagent evidence, batch skill guards, cmd placement test, machine-file guard, helper.sh windows refusal
- Update helper-cmd.test.js with required assertions
- Record the helper.cmd implementation, amended layout and found defects
- rebase fork once per day on helper launch
- Test directories with a trailing backslash, not a NUL member
- Engineering Principles, Coder Routing & Stack Craft UPDATED
- retire dead agent-process doc and skills-lock, fix install docs, add retired-paths guard test
- Require a craft skill citation in every subagent brief
- lib folder: vendored templates and helpers
- Add helper vocabulary for the Windows entry point
