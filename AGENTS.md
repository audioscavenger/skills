# Skills For Wannabe Engineers

Agent skills for everyday engineering work.

## Purpose

This repository ships reusable agent skills. Repo engineering rules live in [docs/repo-rules.md](docs/repo-rules.md); read it before adding, promoting, or removing a skill.

## Instruction order

1. Follow this root guide.
2. After adding, renaming, or removing a skill, install this repo's skills: run `helper.cmd` and choose 2. Choice 1 links the two external collections. `helper.sh` is maintainer-only and unsupported on Windows.
3. Load the `communication-style` skill once, at session start, before your first reply.

## Always-on constraints

- One skill per directory under `skills/`, each with a `SKILL.md` and an `agents/openai.yaml`.
- Every subagent brief names the stack craft skill for the ticket's target stack tag and requires the subagent to cite one rule from it that changed a decision. A brief without both is incomplete: a fresh context loads no skill on its own.
- One writer per file. Never give two agents the same file. A subagent must never run `git checkout`, `git restore`, `git stash` or `git reset` in the shared working tree; its own edits only, or it reverts a peer's work.
- A subagent report is a claim, not evidence. Check its commit SHA exists with `git show --stat`, confirm it touched only its ticket's files, and run `npm run check` yourself before closing a ticket.
- No em dashes in any prose. Machine-wide file, encoding, and line-ending rules live in the global `~/.config/opencode/AGENTS.md`.
- `changelog/` is read-only: a fix, feature, or merged PR lands without a changelog line. Release notes are written only when the maintainer asks, through the repo-local [update-changelog](.agents/skills/update-changelog/SKILL.md) skill.

## Pointers (trigger-first)

- Adding or promoting a skill is two edits: `plugin.json`'s `skills` array, and one linked line in `README.md`. See repo-rules for the rest.
- Invocation mode or `openai.yaml`: [docs/invocation.md](docs/invocation.md).
- Shipped skill long-form docs: [docs/writing-docs.md](docs/writing-docs.md).
- Install commands for other agents: [docs/install-block.md](docs/install-block.md).
- Installing the changelog package into another repository: [docs/install-changelog-package.md](docs/install-changelog-package.md), via the [setup-update-changelog](skills/setup-update-changelog/SKILL.md) skill.
- Domain vocabulary: [GLOSSARY.md](GLOSSARY.md) and [docs/adr/](docs/adr/).
- Past decisions and implementation records: [docs/wiki/index.md](docs/wiki/index.md).
- Issue tracker and triage labels: [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md) and [docs/agents/triage-labels.md](docs/agents/triage-labels.md).
- **Agent setup**: [docs/agent-setup.md](docs/agent-setup.md) (machine/environment).

## Validation

`package.json` holds the version; run `npm run sync-version` after changing it.
Release prep runs the full `npm run check` suite locally. The pre-commit hook runs `npx lint-staged` and `npm run changelog:check`. The post-merge hook prunes local branches already merged into the current branch.

When the maintainer says "release" and "push", in either order, that is one complete instruction: finish all local work, merge the work branch into `main`, run the changelog and release mechanism, create the tag, push `main` and the tag, publish the Gitea Release via MCP `release_write`, then delete the merged local branches and worktrees this work created. Do the steps in the order of least friction. This shorthand never needs a tag-only versus main-plus-tag question.

## Engineering Principles, Coder Routing & Stack Craft

Read [docs/engineering-principles.md](docs/engineering-principles.md) before planning, writing, or reviewing code: it lists the applicable `~/.agents/skills/pstack/` principle and stack-craft skills per phase, coder subagent dispatch rules, and the review/retro skills. Load the matching stack-craft skill for the ticket's target stack tag. Readers use their own skills install location (the folder their config/helper points at, e.g. SKILLS_DEST in helper_custom.cmd) instead of this machine's path.
