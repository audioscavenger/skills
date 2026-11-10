One skill per directory under `skills/`, each with a `SKILL.md` and an
`agents/openai.yaml`. Run `scripts/link-skills.sh` after adding, renaming, or
removing a skill: it links everything into `~/.claude/skills` and
`~/.agents/skills`, so installed skills follow a `git pull`.

Repo engineering rules are in [docs/repo-rules.md](docs/repo-rules.md).
Read it before adding, promoting, or removing a skill.

Pointers below are trigger-first: each states the condition under which to open
the target, so an agent loads only what the task needs.

- Adding or promoting a skill is two edits: `plugin.json`'s `skills` array, and
  one linked line in `README.md`. See repo-rules for the rest.
- When choosing a skill's invocation mode or editing `openai.yaml`:
  [docs/invocation.md](docs/invocation.md).
- When writing a shipped skill's long-form docs (template and section order):
  [docs/writing-docs.md](docs/writing-docs.md).
- When editing install commands for other agents:
  [docs/install-block.md](docs/install-block.md).

Skill flow guardrail: after a grilling session that reaches shared
understanding, always offer to run `to-spec` next: turn the thread into a
spec and publish it to the issue tracker, and for work spanning more than
one session, continue with `to-tickets`. Never jump from interview
straight into implementation.

`package.json` holds the version; run `npm run sync-version` after changing it.
`npm run check` runs lint, format check and tests; it is the gate CI and the
pre-commit hook enforce.

No em dashes in any prose in this repo. Machine-wide file, encoding, and
line-ending rules live in the global `~/.config/opencode/AGENTS.md`.

Add a `CHANGELOG.md` entry for any change here, agent-made ones included.
Format: the `changelog` skill. Where the stamp goes is this repo's own rule,
not the skill's: an entry sits under `## Released` stamped with the bumped
version, never left in `## Unreleased` ([docs/repo-rules.md](docs/repo-rules.md),
"Versioning and releases").

Domain vocabulary is [GLOSSARY.md](GLOSSARY.md) with decisions in
[docs/adr/](docs/adr/); when discussing terminology or recording an ADR, see
[docs/agents/domain.md](docs/agents/domain.md).
When publishing to or fetching from the issue tracker, or working triage
labels: [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).
[docs/agents/triage-labels.md](docs/agents/triage-labels.md).
When closing an implemented ticket, include the close reason (`Reason: completed` / `not planned` / `wontfix`).
When working with tasks or decision records: `docs/jira/` holds local,
gitignored open work; ADRs (`docs/adr/`) are committed, strictly sequential
(`0001-...`), and never reference task numbers. See [docs/tasks.md](docs/tasks.md) for the
mechanism and [docs/repo-rules.md](docs/repo-rules.md) for the rule.

### Ticket update rule

After implementing any ticket (checking all checkbox items, committing code, passing tests), the agent MUST post the close reason first via `gt issue comment <number>`: `Reason: completed` when the work is done, or `Reason: not planned` for rejections. Then close the ticket with `gt issue close <number>`. The agent must also update `CHANGELOG.md`. A sub-agent reviewing the work must check the ticket was closed with the right reason; if not, treat the ticket as incomplete even if the code is present.
