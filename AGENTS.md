# Skills For Wannabe Engineers

Agent skills for everyday engineering work.

## Purpose

This repository ships reusable agent skills. Repo engineering rules live in [docs/repo-rules.md](docs/repo-rules.md); read it before adding, promoting, or removing a skill.

## Instruction order

1. Follow this root guide.
2. Run `scripts/link-skills.sh` after adding, renaming, or removing a skill.
3. Load the `communication-style` skill once, at session start, before your first reply.

## Always-on constraints

- One skill per directory under `skills/`, each with a `SKILL.md` and an `agents/openai.yaml`.
- Every subagent brief names the stack craft skill for the ticket's target stack tag and requires the subagent to cite one rule from it that changed a decision. A brief without both is incomplete: a fresh context loads no skill on its own.
- No em dashes in any prose. Machine-wide file, encoding, and line-ending rules live in the global `~/.config/opencode/AGENTS.md`.
- `changelog/` is read-only: a fix, feature, or merged PR lands without a changelog line. Release notes are written only when the maintainer asks, through the `update-changelog` skill.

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
- **Agent process**: [docs/agent-process.md](docs/agent-process.md) (skill flow, tickets, parallel agents).
- **Engineering principles & coder routing**: [docs/agent-process.md](docs/agent-process.md) (phase 1-3 skills).

## Validation

`package.json` holds the version; run `npm run sync-version` after changing it.
`npm run check` runs lint, format check, slop check, and tests; CI and the pre-commit hook enforce it. The pre-commit hook also runs `npm run changelog:check`.

## Engineering Principles, Coder Routing & Stack Craft

Read [docs/engineering-principles.md](docs/engineering-principles.md) before planning, writing, or reviewing code: it lists the applicable `~/.config/opencode/skills/pstack/` principle and stack-craft skills per phase, coder subagent dispatch rules, and the review/retro skills. Load the matching stack-craft skill for the ticket's target stack tag.
