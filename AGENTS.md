# Skills For Wannabe Engineers

Agent skills for everyday engineering work.

## Purpose

This repository ships reusable agent skills. Repo engineering rules live in
[docs/repo-rules.md](docs/repo-rules.md); read it before adding, promoting, or
removing a skill.

## Instruction order

1. Follow this root guide.
2. Run `scripts/link-skills.sh` after adding, renaming, or removing a skill.
3. Load the `communication-style` skill once, at session start, before your
   first reply.

## Always-on constraints

- One skill per directory under `skills/`, each with a `SKILL.md` and an
  `agents/openai.yaml`.
- No em dashes in any prose. Machine-wide file, encoding, and line-ending rules
  live in the global `~/.config/opencode/AGENTS.md`.
- `changelog/` is read-only: a fix, feature, or merged PR lands without a
  changelog line. Release notes are written only when the maintainer asks,
  through the `update-changelog` skill.

## Pointers (trigger-first)

- Adding or promoting a skill is two edits: `plugin.json`'s `skills` array, and
  one linked line in `README.md`. See repo-rules for the rest.
- Invocation mode or `openai.yaml`: [docs/invocation.md](docs/invocation.md).
- Shipped skill long-form docs: [docs/writing-docs.md](docs/writing-docs.md).
- Install commands for other agents: [docs/install-block.md](docs/install-block.md).
- Installing the changelog package into another repository:
  [docs/install-changelog-package.md](docs/install-changelog-package.md), via
  the [setup-update-changelog](skills/setup-update-changelog/SKILL.md) skill.
- Domain vocabulary: [GLOSSARY.md](GLOSSARY.md) and [docs/adr/](docs/adr/).
- Past decisions and implementation records: [docs/wiki/index.md](docs/wiki/index.md).
- Issue tracker and triage labels:
  [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md) and
  [docs/agents/triage-labels.md](docs/agents/triage-labels.md).

## Skill flow

After a grilling session that reaches shared understanding, always offer to run
`to-spec` next, then `to-tickets` for work spanning more than one session.
Never jump from interview straight into implementation.

## Validation

`package.json` holds the version; run `npm run sync-version` after changing it.
`npm run check` runs lint, format check, slop check, and tests; CI and the
pre-commit hook enforce it. The pre-commit hook also runs `npm run
changelog:check`.

## Parallel agents

Never assign two parallel agents the same file. Sequence edits to shared files.

## Ticket update rule

After implementing a ticket (all checkboxes checked, code committed, tests
passing), post the close reason first via `gt issue comment <number>`:
`Reason: completed` when done, or `Reason: not planned` for rejections. Then
close with `gt issue close <number>`. A reviewer must check the ticket was
closed with the right reason; otherwise treat it as incomplete.

## Tasks and ADRs

`docs/jira/` holds local, gitignored open work; ADRs in `docs/adr/` are
committed, strictly sequential (`0001-...`), and never reference task numbers.
See [docs/tasks.md](docs/tasks.md).
