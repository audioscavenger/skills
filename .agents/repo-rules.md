# Repo rules

The engineering rules for this repo. `AGENTS.md` points here rather than
inlining them, so they load only when an agent is actually changing a skill.

This is a personal tool repo, not a product. Rules earn their place by stopping
a mistake that has actually happened here, or one that is cheap to prevent now.
Do not add a rule "for completeness".

## Layout

Skills live under `skills/`, one directory per skill, each holding a `SKILL.md`
and an `agents/openai.yaml`.

| Bucket         | Ships in the plugin | Notes                                              |
| -------------- | ------------------- | -------------------------------------------------- |
| `tools/`       | Yes                 | The skills I actually use day to day                |
| `productivity/`| Yes                 | Workflow and automation skills                      |
| `operations/`  | Yes                 | Guardrail and validation skills                     |

`engineering/`, `in-progress/`, `misc/` and `deprecated/` are retired. Do not
create or reference them.

`scripts/link-skills.sh` links everything into
`~/.claude/skills` and `~/.agents/skills`. Run it after adding, renaming, or
removing a skill.

## Adding or removing a skill

Two edits, and nothing else is required:

1. `.claude-plugin/plugin.json`, in the `skills` array, for a skill that ships.
   A skill in any non-shipped bucket stays out of it.
2. One line in the top-level `README.md`, linking the skill name to its
   `SKILL.md`. Shipped skills only.

Do not restate a skill's flags, caveats, or usage in the README. That content
lives in the skill's `SKILL.md`, and where a skill has behaviour worth
explaining at length it also has a human-facing page. The README is an index,
not a second copy: duplicated prose drifts, and it has.

Bucket `README.md` files describe the bucket, not every skill in it.

## Docs pages

A shipped skill gets a human-facing docs page only when it has behaviour worth
explaining to a human: what it does, when to reach for it, common questions,
and how to tell it is working. The template and the section order are in
[writing-docs.md](./writing-docs.md). A skill whose `SKILL.md` says it all
needs no page.

## Invocation

Every `SKILL.md` is either user-invoked (human only) or model-invoked (model or
human), and the two files that record it must agree. See
[invocation.md](./invocation.md).

## Tasks

Tasks are local, gitignored (see `.gitignore`: `.agents/jira/`), and never
committed. They live at `.agents/jira/NNNN-<slug>.md`, flat (no `todo/` or
`done/` subfolders). A completed task is logged to `CHANGELOG.md` (use the
`changelog` skill) and then deleted.

- Numbers are assigned sequentially as `max(existing) + 1` (no counter file); a number is never reused, so gaps are normal after a task is deleted.
- ADRs (`docs/adr/`) and tasks (`.agents/jira/`) have separate sequences.
- An ADR may describe the reason for a task (via `ADR: 0001` in the task
  file) but an ADR **must never reference a task number**, because tasks
  are local and may be lost. See `.agents/tasks.md`.

## Versions

`package.json` is the source of truth for the version.
`.claude-plugin/plugin.json` carries the same number and is what a user
installs, so after editing the version in `package.json` run:

```bash
npm run sync-version
```

`npm run check-version` verifies the pair and also runs inside `npm test`, so
the two cannot drift unnoticed.

## Versioning and releases

Two different things, do not mix them:

- **Every ordinary commit** bumps the patch digit in `package.json` in the
  plain `1.5.9` format, then runs `npm run sync-version`. It publishes
  nothing.
- **A release** is the word for: bump the version to the one being shipped,
  commit, tag the commit `v1.6.0` (same numbers as `package.json`, plus the
  `v` prefix), and push the tag. Releasing is what triggers publication; no
  ordinary commit does.

The Gitea Actions workflow `.github/workflows/release.yml` runs on `v*` tag
pushes: it verifies the tag matches `package.json`, syncs the manifests, and
presents a download for that version at Gitea's releases page. Publishing to
public surfaces (skills.sh, the plugin marketplace) is a later, separate
step that reuses the same tag trigger.

## Workflows

Both workflows (`.github/workflows/`) run in the custom runner image built
from `docker/runner-tea`, which has tea, git, curl and node on PATH. See
[docker/README.md](../docker/README.md) for the build, push and switch steps.

One rule covers every workflow, and it is enforced by
`test/workflows.test.js` (part of `npm test`): **the job container cannot
resolve the runner's internal Gitea address, so every network call must go to
the public instance URL** `https://gitea.derewonko.com`.

- Git traffic: rewrite the address in the job, via
  `git config --system url."https://gitea.derewonko.com/".insteadOf "http://server:3000/"`.
  `actions/checkout` reads it from there.
- API traffic: use `tea`, logged in to the public instance in the workflow's
  own login step. Do not use `softprops/action-gh-release`: it reads the
  internal address and fails with `Could not resolve host: server`.

Both workflows start with a preflight step that curls the public instance, so
an unreachable instance fails in seconds instead of after the checkout step
retries. Before pushing a tag locally, check the same thing:

```bash
git ls-remote https://gitea.derewonko.com/audioscavenger/skills
```

`npm test` rejects a workflow that names the internal address (other than in
the rewrite itself), uses a banned release action, or passes tea a flag the
installed tea does not have.

## House style

No em dashes in any prose in this repo: `SKILL.md` files, docs, `README.md`,
`CHANGELOG.md`, ADRs, comments. Where a sentence reaches for one, rewrite it
with a comma, colon, period, parentheses, or a conjunction. Never do a blind
character substitution.

Machine-wide file, encoding, and line-ending rules live in the global
`~/.config/opencode/AGENTS.md`, not here.