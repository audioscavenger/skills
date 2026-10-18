## What it does

`setup-matt-pocock-skills` configures a repository for the engineering skills so they have a shared place to read and write issues, triage labels, and domain documentation. Its defining constraint is that it is **run-once setup**: it scaffolds per-repo configuration files (`docs/agents/issue-tracker.md`, `docs/agents/domain.md`, `docs/agents/triage-labels.md`) and an `## Agent skills` block in `CLAUDE.md`, after which the other engineering skills (`to-tickets`, `triage`, `to-spec`, `wayfinder`, and friends) read from those files instead of asking you each time.

## When to reach for it

- **Invocation mode.** You invoke this by typing `/setup-matt-pocock-skills`, and the agent won't reach for it on its own.
- **Trigger boundary.** Reach for this before first use of any other engineering skill in a repo, when you need to pick where issues live (GitHub, GitLab, Gitea via `tea`, or local markdown under `.scratch/`), confirm the triage label vocabulary, and set the domain-doc layout. It is not a per-session skill; run it once per repository.

## Prerequisites

None. It runs anywhere and writes only into the current repo.

## Where it fits

- **Role.** A **run-once setup** skill (`setup-matt-pocock-skills`). It prepares the ground so the chain skills (`grill-with-docs` → `to-spec` → `to-tickets` → `implement` → `code-review`) have an issue tracker and label vocabulary to work with.
- **Neighbours.** [`to-tickets`](https://gitea.derewonko.com/audioscavenger/skills-to-tickets) and [`triage`](https://gitea.derewonko.com/audioscavenger/skills-triage) consume the issue tracker and labels this skill configures.
- **The map.** See [ask-matt](https://gitea.derewonko.com/audioscavenger/skills-ask-matt), the router over the whole skill set.

## Common questions

- **Does it create issues on GitHub?** Only if you choose GitHub as the tracker during setup; then skills like `to-tickets` call `gh issue create`. If you choose local markdown or Gitea, they write files or `tea` commands instead.
- **Do I have to pick GitHub?** No. The setup offers GitHub, GitLab, Gitea (`tea` CLI), or local markdown under `.scratch/`. Pick the tracker you actually use.
- **Do I need to create labels?** Only if you keep the defaults and the tracker lacks them. On GitHub/GitLab/Gitea the setup creates the five canonical triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) if missing; on local markdown they are recorded as `Status:` lines instead.

## It's working if

- `CLAUDE.md` (or `AGENTS.md`) carries an `## Agent skills` block with `### Issue tracker`, `### Triage labels`, and `### Domain docs` sub-blocks.
- `docs/agents/issue-tracker.md`, `docs/agents/domain.md`, and `docs/agents/triage-labels.md` exist and match the choices you made during setup.
- The other engineering skills read from `docs/agents/*.md` without asking you where issues live.
