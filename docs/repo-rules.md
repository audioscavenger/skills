# Repo rules

The engineering rules for this repo. `AGENTS.md` points here rather than
inlining them, so they load only when an agent is actually changing a skill.

This is a personal tool repo, not a product. Rules earn their place by stopping
a mistake that has actually happened here, or one that is cheap to prevent now.
Do not add a rule "for completeness".

## Layout

Skills live under `skills/`, one directory per skill, each holding a `SKILL.md`
and an `agents/openai.yaml`.

| Skill                     | Ships in the plugin | Notes                                                 |
| ------------------------- | ------------------- | ----------------------------------------------------- |
| `communication-style/`    | Yes                 | Writing style rules for all text                      |
| `ecs-craft/`              | Yes                 | Entity-Component-System architecture and ordering     |
| `msdos-craft/`            | Yes                 | Windows batch authoring and parser traps              |
| `node-commonjs-craft/`    | Yes                 | CommonJS module structure and testing standards       |
| `php-craft/`              | Yes                 | PHP engineering craft and error handling              |
| `python-craft/`           | Yes                 | Python craft and async/IO discipline                  |
| `react-craft/`            | Yes                 | Component boundaries, state, and typing               |
| `setup-update-changelog/` | Yes                 | Install the changelog package into another repository |
| `shell-craft/`            | Yes                 | POSIX/Bash scripting and idempotency                  |
| `sql-craft/`              | Yes                 | Schema design, indexing, transactions                 |
| `update-changelog/`       | Yes                 | Changelog writing and release notes                   |
| `yt-transcript/`          | Yes                 | YouTube transcript fetching                           |

`engineering/`, `productivity/`, `operations/`, `tools/`, `in-progress/`, `misc/` and `deprecated/` are retired. Do not create or reference them.

`helper.cmd` (Windows, the master: links skills to one destination, wires a repository, links dependencies, rebases the fork) and `helper.sh` (POSIX, linking only, no upkeep) are the two entry points, both at the root.

Batch files never sit beside the JavaScript in `scripts/`. `scripts/helper/` holds the actions the menu calls (`installer`, `wire`, `deps`, `rebase`), and `lib/helper/` holds the cmd helpers they source. `lib/` itself holds the Markdown templates written into a wired repository. Run `helper.sh` after adding, renaming, or removing a skill.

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

Tasks are local, gitignored (see `.gitignore`: `docs/jira/`), and never
committed. They live at `docs/jira/NNNN-<slug>.md`, flat (no `todo/` or
`done/` subfolders). A completed task is logged via the `update-changelog` skill when the maintainer
asks, and then deleted.

- Numbers are assigned sequentially as `max(existing) + 1` (no counter file); a number is never reused, so gaps are normal after a task is deleted.
- ADRs (`docs/adr/`) and tasks (`docs/jira/`) have separate sequences.
- An ADR may describe the reason for a task (via `ADR: 0001` in the task
  file) but an ADR **must never reference a task number**, because tasks
  are local and may be lost. See `docs/tasks.md`.

## Checks

`npm run check` runs seven things, in this order:

| Command                  | Catches                                                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`           | Oxlint errors, including plugins in `tools/oxlint/`                                                                                    |
| `npm run arch:lint`      | Architecture rules (`scripts/arch-lint.js`)                                                                                            |
| `npm run comments:check` | Comment runs the fixer would merge (`scripts/fix-comments.mjs --check`)                                                                |
| `npm run ratchet:check`  | Narrating comment count above the frozen baseline (`scripts/comment-ratchet.mjs --check`, baseline in `scripts/comment-baseline.json`) |
| `npm run format:check`   | Anything Prettier would rewrite                                                                                                        |
| `npm run slop:check`     | En/em dashes and ellipses in code                                                                                                      |
| `npm test`               | Versions, skills, workflows, changelog                                                                                                 |

The comment count may only drop; regenerate the baseline with
`node scripts/comment-ratchet.mjs --write-baseline` when it drops.

`.github/workflows/release.yml` runs them before publishing, and
`.github/workflows/test.yml` runs them on every push and pull request to
`main`, so nothing reaches a tag that has not passed.

The pre-commit hook runs `npx lint-staged`, then `npm run changelog:check`.
For staged JS files, `lint-staged` runs `scripts/fix-slop.mjs`, then
`scripts/fix-comments.mjs`, then `oxlint --fix`, then `prettier --write`; for
staged Markdown, `scripts/fix-slop.mjs` then `prettier --write`; for JSON and
YAML, `prettier --write`. That is the automatic half of the house style rule
below; `slop:check` is the half that fails a build. The pre-push hook only
guards `v*` tags: it checks the released changelog note exists and agrees with
`package.json`.

## Versions

Git history is the version ledger. The last `v*` tag and the non-merge commits
after it determine the next release version. Ordinary commits never change
`package.json` or `.claude-plugin/plugin.json`; no separate counter file
exists.

At release, the default version is the patch number of the last `v*` tag plus
the count of non-merge commits since that tag. Last tag `v1.6.4` plus 5
non-merge commits gives `1.6.9`. An explicit `--version` overrides the
computed default for a minor, major, or corrective release. A named version
must be at least the computed default and greater than the current
`package.json` version. A named version lower than the computed default,
equal to or backward from the current version, or malformed is rejected, with
both the named and computed versions reported. Two named versions must agree;
otherwise both are reported and the release is rejected. With no named
version, if the computed default is not greater than the current
`package.json` version, stop and ask for an explicit `--version`.

`package.json` records the released version and `.claude-plugin/plugin.json`
carries the same number, which is what a user installs. `npm run release` bumps
both, exactly once per release. If the pair drifts, repair it with:

```bash
npm run sync-version
```

`npm run check-version` verifies the pair and also runs inside `npm test`, so
the two cannot drift unnoticed.

## Versioning and releases

Two different things, do not mix them:

- **An ordinary commit** changes code or docs and never changes the version.
  It publishes nothing. The ledger is the commit history since the last `v*` tag.
- **A release** is the word for: run `npm run release` (which promotes
  `changelog/unreleased.md` into a versioned file, runs the check suite, bumps
  `package.json`, syncs the plugin manifest, and prints the commit/tag
  commands), then commit, tag the commit `v1.6.0` (same numbers as
  `package.json`, plus the `v` prefix), and push the tag. Releasing is what
  triggers publication; no ordinary commit does. Changelog entries are written
  only when the maintainer asks, through the `update-changelog` skill.

The Gitea Actions workflow `.github/workflows/release.yml` runs on `v*` tag
pushes: it verifies that the tag matches `package.json`, syncs the manifests,
runs `npm run changelog:check`, and presents a download for that version at Gitea's
releases page. Publishing to public surfaces is a later, separate step that
reuses the same tag trigger.

## Workflows

Both workflows (`.github/workflows/`) run in the custom runner image built
from `docker/runner-gt` (custom image that bakes in `gt`), or in the official
`gitea/runner` image after migration. See `docker/README.md` for build,
compose migration, and switch steps.

One rule covers every workflow, and it is enforced by
`test/workflows.test.js` (part of `npm test`): **the job container cannot
resolve the runner's internal Gitea address, so every network call must go to
the public instance URL** `https://gitea.derewonko.com`.

- Git traffic: rewrite the address in the job, via
  `git config --system url."https://gitea.derewonko.com/".insteadOf "http://server:3000/"`.
  `actions/checkout` reads this rewrite before fetching.
- API traffic: use `gt`, logged in to the public instance in the workflow's
  own login step. Do not use `softprops/action-gh-release`: it uses the
  internal address and fails with `Could not resolve host: server`.

Both workflows start with a preflight step that curls the public instance. An
unreachable instance fails in seconds instead of after the checkout step
retries. Before pushing a tag locally, check the same thing:

```bash
git ls-remote https://gitea.derewonko.com/audioscavenger/skills
```

`npm test` rejects a workflow that names the internal address (other than in
the rewrite itself), uses a banned release action, or passes gt a flag the
installed gt does not have.

## House style

No em dashes in any prose in this repo: `SKILL.md` files, docs, `README.md`,
`CHANGELOG.md`, ADRs, comments. Where a sentence reaches for one, rewrite it
with a comma, colon, period, parentheses, or a conjunction. Never do a blind
character substitution.

Machine-wide file, encoding, and line-ending rules live in the global
`~/.config/opencode/AGENTS.md`, not here.
