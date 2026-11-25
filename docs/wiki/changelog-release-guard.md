# Changelog release guard (2026-11-25)

## Context

On 2026-11-25 a release run in `9router-helper` promoted `unreleased.md` into `1.2.0.md`, then printed `Command failed: npm run changelog:check` and stopped before the version bump, tag, and push. Standalone `npm run changelog:check` passed seconds later with no file changes in between.

Scout report (2026-11-25, session `ses_dec6ade43ffeFb9xmxP1dEY8pX`) found the cause in `scripts/dev.mjs` `run()`: `spawnSync('npm', args, {cwd, stdio})` without `shell`. On Windows `npm` resolves to `npm.cmd`, which Node cannot exec directly, so the result was `status=null` with `error.code=ENOENT`. `run()` ignored `result.error` and printed a generic failure. `promoteUnreleased` resetting `unreleased.md` to the empty template is intended behaviour (`lib.mjs`), not the cause.

## Decision (2026-11-25)

- `run()` gains `shell: process.platform === "win32"` and checks `result.error` before `status`.
- The pre-push guard acts on `refs/tags/v*` only. It asserts `changelog/<version>.md` exists, has a `title:` line and at least one bullet, and that `package.json` matches the tag. It never reads `unreleased.md`. Main pushes pass through. Escape hatch is `git push --no-verify`.
- Reason for the tag-only scope: `promoteUnreleased` resets `unreleased.md` to the empty template after every release, so gating main pushes on it would block ordinary development between releases.
- `changelog:write` is a separate `dev.mjs` action. It drafts `unreleased.md` from `git log <last v*>..HEAD` with conventional-commit grouping: feat maps to New, fix to Fixes, refactor and perf to Improvements, the rest to Misc; release and merge commits are skipped. It refuses to overwrite a file that already has bullets. The `update-changelog` skill still writes the final title and wording; the generated scaffold is the template.
- CI gate: a tag push asserts the same invariant. In the `skills` repo, `release.yml` already did this on 2026-11-25 via `release-notes.mjs`, so no `test.yml` change was made. In `9router-helper`, the flawed main-push guard in `ci.yml` was replaced with a tag-gated step.
- Surfaces edited on 2026-11-25 (uncommitted working tree at that date): the `skills` repo, the `setup-update-changelog` assets and `SKILL.md`, and `9router-helper`. No `.agents/` installed copy was found, so that surface was moot.

## Verification (2026-11-25, uncommitted working tree)

- `skills`: `npm run check` passed, 64 of 64 tests.
- `9router-helper`: lint clean, 49 of 49 tests.
- Pre-push in both repos: non-tag push exit 0; missing notes file exit 1; version mismatch exit 1.
- `changelog:write` in `skills`: drafted New and Fixes from `v1.6.1..HEAD`; the file was restored after the test.

## Superseded

- The earlier `9router-helper` pre-push and CI guards (main push plus empty `unreleased.md`) were replaced on 2026-11-25.
