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

Before planning, writing, or reviewing code in this repository, read the applicable skills in `.agents/skills/`:

### Phase 1: Planning & Architecture (`to-spec`, `to-tickets`, `chief-of-staff`)

- `.agents/skills/principle-subtract-before-you-add/SKILL.md` — delete or simplify existing layers before adding anything new.
- `.agents/skills/principle-outcome-oriented-execution/SKILL.md` & `.agents/skills/principle-model-the-domain/SKILL.md` — define domain types, interfaces, and invariants first.
- `.agents/skills/principle-type-system-discipline/SKILL.md` & `.agents/skills/principle-boundary-discipline/SKILL.md` — parse external data at boundaries and make illegal states unrepresentable.
- `.agents/skills/principle-foundational-thinking/SKILL.md` — design around core data structures and change seams.

### Phase 2: Implementation (`implement-spec`, `chief-of-staff`, `coder`, `coder-fast`)

- **Coder Subagent Dispatch:** Spawn parallel instances of `coder` (up to 6 concurrent tickets) for standard or multi-file implementation work. Use `coder-fast` only for small, mechanical, single-file edits (renames, config tweaks, boilerplate tests). Never pick a coder by language or stack—load the matching stack craft skill instead.
- `.agents/skills/principle-minimize-reader-load/SKILL.md` & `.agents/skills/principle-fix-root-causes/SKILL.md` — keep functions shallow, state local, and fix root causes instead of adding silent guards.
- For stateful scripts, retries, or shared state: `.agents/skills/principle-make-operations-idempotent/SKILL.md` & `.agents/skills/principle-separate-before-serializing-shared-state/SKILL.md`.
- Load the matching stack craft skill for the ticket's target stack tag:
  - `.agents/skills/node-commonjs-craft/SKILL.md` (`[node]`)
  - `.agents/skills/ecs-craft/SKILL.md` (`[ecs]`)
  - `.agents/skills/react-craft/SKILL.md` (`[react]`)
  - `.agents/skills/python-craft/SKILL.md` (`[python]`)
  - `.agents/skills/php-craft/SKILL.md` (`[php]`)
  - `.agents/skills/sql-craft/SKILL.md` (`[sql]`)
  - `.agents/skills/shell-craft/SKILL.md` (`[shell]`)

### Phase 3: Review & Final Audit, retro (`reviewer`)

- `.agents/skills/no-comments/SKILL.md` — strip redundant/narrating comments and enforce stack craft Hard Bans (no hardcoded literals, no scattered `process.env`, no chained test assertions).
