# Changelog

## [1.6.110] - 2026-12-23

### Improvements

- **Docs:** repo files no longer name this machine's folders. Home paths read as `~/...`, local roots read as `<example>/...`, and generic examples carry the word example, so every reader substitutes their own config instead.

## [1.6.108] - 2026-12-23

### New

- **improve-agents:** a user-invoked skill that audits a repo's AGENTS.md, skills, and agent definitions, removes needless restraint, and proves the result on real requests before handing back what changed.

### Improvements

- **Docs:** README opening now states what this repo is and who it is for, in two short paragraphs, with a contents list and one section per skill.

## [1.6.100] - 2026-12-22

### New

- **Helper:** menu choices now take a single keypress with no Enter, with one shared `:ReadKey` in `lib/helper/common.cmd` answering keypresses on a console and one line when input is redirected.
- **Helper:** the yt-transcript preset reads the saved config before prompting, marks the current profile and whisper path in green, and reuses them on Enter.

### Improvements

- **Helper:** syncing a collection prints one line: `success: N updates.` with the commits pulled, or `Already up to date.`
- **Helper:** fatal errors from all helper scripts print through one colored `:Error` in `lib/helper/common.cmd`, and every helper script loads its colors even when run on its own.

### Misc

- **Docs:** msdos-craft now states the default batch block indentation is 2 spaces.

## [1.6.98] - 2026-12-21

### Fixes

- **Docs:** **yt-transcript:** the README process diagram is back under the skill section, showing the full cache, caption and transcription ladder for a fetch.

## [1.6.97] - 2026-12-21

### New

- **Helper:** missing external collections are cloned and both pstack and skills-mattpocock pull on every run, so the linked skills stay current without hand-run clones.
- **Helper:** menu choice 5 configures yt-transcript, listing browser profiles, saving the cookies profile, and setting up Faster-Whisper-XXL from an existing path or the pinned download.

### Improvements

- **Docs:** the README now states what this repo ships, presents a skills table grouped by invocation mode, and explains the Windows Helper install before the marketplace routes.
- **Docs:** the install guide and repo rules now follow the same Helper-first order and no longer point Windows users at helper.sh.
- **Node:** the repo declares Node 22 or newer for yt-transcript and the changelog tooling.

### Misc

- **Changelog:** update-changelog now lives in `.agents/skills` and reaches other repositories only through setup-update-changelog; the plugin lists 11 skills.
- **Helper:** the Matt Pocock fork no longer rebases on every launch.

## [1.6.87] - 2026-12-20

### Misc

- Lint: test files can no longer chain a call inside an assertion (`assert.equal(parse(x), 1)`); the architectural lint flags it and 39 existing sites now assign the result to a named variable first. The lint walk also stopped listing every file twice.
- Docs: **yt-transcript:** the SKILL.md transcription section now states the paths the code actually requires: absolute `whisperBin` and `ffmpegBin` from config, PATH is never searched, ffmpeg is required, and no `.vtt` artifact is produced on the transcription path.

## [1.6.86] - 2026-12-20

### New

- **yt-transcript:** the skill now downloads and keeps its own yt-dlp copy current on every run, so transcript fetches work on a fresh machine with nothing installed on PATH.
- **yt-transcript:** transcription of videos without captions follows a resumable ladder written in the README: an existing transcript is returned as-is, then a half-finished transcription resumes instead of starting over.
- **yt-transcript:** transcription output is sentence-formatted text inside the delivered transcript, with the downloaded audio removed after delivery by default.

### Fixes

- **yt-transcript:** an outdated yt-dlp no longer surfaces as a mysterious fetch failure, because the update check runs before the fetch and a failed check falls back to the copy on disk.
- **yt-transcript:** a transcription that fails mid-run keeps its audio file, so fixing the cause lets the next run resume instead of downloading again.

### Misc

- Testing: a gated live transcription test proves the captions-disabled path on the maintainer machine, and skips itself when the script is unchanged.
- Docs: sample test videos and the phrase "sample transcription" are documented in one place.

## [1.6.76] - 2026-12-19

### Improvements

- Actions: removed workflows from this repo and the mirror, so checks run locally before a release

### Fixes

- Branches: merged local branches are removed automatically after a merge

## [1.6.73] - 2026-12-18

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

## [1.6.37] - 2026-12-14

### New

- YT-Transcript: `--ytdlp-bin` flag and `ytdlpBin` config key, so the caption download path can be exercised by tests instead of every run needing the real binary.

### Fixes

- YT-Transcript: captions that yt-dlp downloads without a video id in the filename are adopted instead of reported as "the video may have no captions". Captions now land in a per-run directory and are moved into history with a cross-volume fallback, a lang-only name is attributed only when one video was requested, failures print the yt-dlp stderr tail with a `yt-dlp -U` hint when the extractor is out of date, and a run that downloaded captions it could not attribute exits non-zero.

## [1.6.36] - 2026-12-07

### New

- Register stack craft skills and update plugin.json & README
- YT-Transcript --transcribe opt-in feature implementation and verification

### Misc

- Address 6 retro findings and architectural lints

## [1.6.32] - 2026-11-30

### New

- Implement findFasterWhisperBinary and precheck
- Binary detection + precheck (#51)
- Code split lib/transcribe.js + transcribe path (#50)
- Add transcriber object to config schema

### Fixes

- Quote SKILL.md descriptions with unescaped colon

### Misc

- Update SKILL.md for --transcribe flag
- Implement buildTranscribeArgs and runTranscriber per spike #48
- Ticket #47: ADR supersession + glossary update yt-transcript --transcribe
- Tighten yt-transcript description wording

## [1.6.23] - 2026-11-26

### New

- Agent rules: parallel agents work on separate files; edits to a shared file run in sequence.
- Glossary: Release name, Release headline, and Release notes have entries.
- Release evidence: a check compares published Releases with recorded names, headlines, and bullets to catch drift.

### Improvements

- **Release flow:** `bump X and ship`, `push and release`, and `push and ship` prepare the version locally, then ask before the tag is pushed.
- Release contract: a confirmed `v*` tag push is the only thing that creates a public Gitea Release; `main` stays untouched.
- Versions: the next number comes from the last tag and the commits since it, so ordinary commits leave the installed version alone.
- Setup verification: installing the changelog package checks every helper script and skips version sync when the target has no plugin file.
- Skill headers: `name`, `description`, `license`, and `compatibility` keep one order, and agents cannot run `update-changelog` on their own.

### Fixes

- **Published Releases:** five older Gitea Releases showed descriptive names and notes without the headline; they were corrected in place with bullets kept.
- Release notes: published Releases now use `v` plus version as the name, open with the headline, and take their body from the new changelog files.

## [1.6.4] - 2026-11-25

### New

- Setup skill: install the changelog package into another repository.

### Fixes

- Setup skill: corrected gaps in the setup-update-changelog procedure.

## [1.6.1] - 2026-11-15

### New

- Vendored anti-slop Oxlint plugin under `tools/oxlint/anti-slop/` with 19 rules, shared helpers and a vendored stylistic padding-line rule.
- Local `dash/no-unicode-dash` Oxlint plugin in `tools/oxlint/dash/` for the house no-em-dash rule.
- `scripts/fix-comments.mjs` merges three or more consecutive standalone `//` comments into block comments, using a real parser.

### Improvements

- Linting migrated from ESLint to Oxlint: `eslint.config.js` removed, `.oxlintrc.json` generated via `@oxlint/migrate`, `lint`/`lint:fix` scripts point at `oxlint`.
- `@oxlint/plugins` pinned to match the installed Oxlint version so the vendored anti-slop plugin loads.
- `.lintstagedrc` merged with the OllaSieve layout: `fix-slop.mjs`, `fix-comments.mjs`, `oxlint --fix` and `prettier --write` run on staged code files.
- `espree` promoted to a direct devDependency so `scripts/fix-slop.mjs` and `scripts/fix-comments.mjs` resolve their parser.
- `.prettierignore` and `.gitignore` updated to exclude the vendored tooling and installed skill assets.

### Fixes

- Removed the obsolete `tools/edit.ts` OpenCode override (deprecated, never worked).
- `scripts/fix-comments.js` converted to ESM `scripts/fix-comments.mjs` so it runs under the repo's module system.

### Misc

- `tools/oxlint/` consolidates the vendored anti-slop plugin and the local dash plugin under one directory.
- Several anti-slop rules downgraded to `warn` in `.oxlintrc.json` so they still report without failing the gate.

## [1.6.0] - 2026-11-14

### New

- Per-release changelog files under `changelog/` with a generated `changelog/index.json`.
- `update-changelog` and `communication-style` skills.

### Improvements

- `CHANGELOG.md` is now generated from `changelog/*.md`.
- `dev.mjs` provides a single release flow: promote, check, bump, sync.
- `update-changelog` guides release-note drafting from git history.
- `communication-style` filters AI patterns in all written text.
- AGENTS.md reorganized into trigger-first sections.
- Added an install guide for adopting the mechanism in other repos.

### Fixes

- Removed obsolete OpenChamber scripts and broken imports.
- Dropped VS Code and SDK surfaces from changelog generation.
- `## App` is now required in every release file.

### Misc

- Removed the old `changelog` skill.
- Removed canary notes, changelog card, and changed-file ratchet scripts.
- Pre-commit hook now runs `changelog:check`.
- Release workflow uses `changelog:check` and non-empty release notes.

## [1.5.34] - 2026-11-10

### Improvements

- `selectVttFiles` no longer repeats the `.vtt` and `subs` prefix tests that `idFromFileName` already performs, and `idFromFileName` now anchors its slug pattern like the legacy pattern beside it.

### Fixes

- The fix narrative that appeared twice, once in the doc comment and again at the call site, is down to one line each.

## [1.5.33] - 2026-11-09

### New

- Added a repo-consistency test that fails when a `CHANGELOG.md` entry is left in `## Unreleased`.

### Improvements

- Sharpened the `AGENTS.md` changelog pointer to name `docs/repo-rules.md` "Versioning and releases" as the authority for where a stamp goes.

## [1.5.32] - 2026-11-08

### Fixes

- A run now only rewrites the video(s) it was asked for, leaving every other entry's `.md` frontmatter and `index.json` entry in the storage dir untouched.

## [1.5.31] - 2026-11-07

### New

- Added lint, format and slop gates: `eslint.config.js` retargeted from its original project to this repo's layout (`skills/`, `test/`, `scripts/`, root files), with `npm run lint`, `format`, `format:check`, `slop`, `slop:check` and an aggregate `npm run check`; devDependencies `eslint`, `@eslint/js`, `eslint-config-prettier`, `globals` and `espree` added, `.prettierignore` created. `scripts/fix-slop.mjs` is wired into the pre-commit hook for code files, its Windows entrypoint guard now compares file URLs (the old string form silently did nothing under Git Bash), and its default scan covers `skills/` and `test/` instead of the original project's directories. `.lintstagedrc` no longer calls two scripts that do not exist here. `.github/workflows/test.yml` and `release.yml` now run the same three gates. `release.yml` refuses to publish when `## Unreleased` still has entries or when no entry carries the tagged version, and release-note extraction is version-bounded instead of trailing into older releases. Added repo tests asserting both release guards, that every `skills/` directory is declared in `plugin.json`, and that the README links every declared skill; `plugin.json` now ships `changelog` as well as `yt-transcript`. The pre-commit hook no longer bumps the version, so a release can stamp and tag the same number.
- Added global OpenCode tool overrides for `edit` and `write` (`tools/edit.ts`, `tools/write.ts`) with robust matching, atomic writes, near-miss diagnostics, and an escape-proof `oldFile`/`newFile` channel; installer `scripts/install-opencode-tools.sh`; unambiguous global rule (rewrite under ~100 lines). Findings note for ticket #32 in scratch dir.
- Added pre-commit hooks (husky + lint-staged + prettier) with an automatic patch version bump and plugin version sync in `.husky/pre-commit`; verified end-to-end on the setup commit. (ticket #31)
- Built a custom tea-enabled runner image (`docker/runner-tea`, based on `gitea/runner-images:ubuntu-latest`) with `tea` baked in; added `docker/README.md` with build/push/switch instructions. Switched both workflows to the new image and dropped the per-run `apt-get` and tea download steps.

### Improvements

- Consolidated the skills layout: moved changelog and yt-transcript skills to `skills/<name>/` at the repo root, deleted the `skills/productivity` and `skills/tools` buckets, consolidated their READMEs into the top-level README.md, updated the `plugin.json` skill array, `scripts/link-skills.sh` targets, `docs/repo-rules.md` bucket table, `docs/install-block.md` Gemini `--path`, and test require paths to reflect the flattened structure.
- Reworked `yt-transcript` history handling: caption files are now named `subs-<slug>-<video_id>.{vtt,md}` using a sanitized, 64-char-capped ASCII slug derived from the video title; each `.md` carries YAML frontmatter (slug/url/author/lang/description) followed by the transcript; a per-directory `index.json` catalogs all processed videos. A run is skipped entirely (no network, no rewrite) when the video is cached and its index entry is complete; `--force` reprocesses; `--dump` prints only the transcript. Legacy UID-only filenames are still recognized as cache.
- Migrated documentation structure from `.agents/` to `docs/`: moved repo-rules, invocation, writing-docs, install-block, domain, issue-tracker, triage-labels, tasks, research, and ADRs under `docs/` with updated cross-references. Task files moved to `docs/jira/` (gitignored). AGENTS.md links updated to reflect new paths.
- Phase 4: migrated runner daemon from deprecated `gitea/act_runner` to `gitea/runner` (Gitea Runner 1.0.0, renamed from `act_runner`; binary `gitea-runner`; download from `dl.gitea.com/gitea-runner/`). Added compose-yaml migration section to `docker/README.md` with admin-registration delete-first rule, `rm -f /docker/gitea/act_runner/.runner`, `docker compose stop/rm/pull/up`, and updated `GITEA_RUNNER_LABELS`. Replaced all `0.2.0` pins with `latest` (CLI and runner tags); `GT_VERSION=latest` in Dockerfile.
- Migrated all workflows from the deprecated `tea` CLI to `gt` (v0.2.0): `release.yml` and `triage-label.yml` now use `gt auth login`, `gt release create`, and `gt issue edit`; the runner image downloads `gt` from `dl.gitea.com/gitea-cli` instead of `tea` from `gitea.com/gitea/tea/releases`, with `ARG TEA_VERSION` renamed to `ARG GT_VERSION` and the download URL updated accordingly. All `tea` references in docs, GLOSSARY, and workflow comments have been replaced with `gt`.
- Researched parallel sub-agent dispatch: concurrent dispatch cancels one agent; sequential dispatch works. Findings note in scratch dir; recommendation to document "dispatch one at a time" in global AGENTS.md. (ticket #29)
- stale references in ADR 0003.
- renamed `issue-tracker-tea.md` to `issue-tracker.md`: one technology per repo (this one uses gt GLI for gittea).
- Tightened `AGENTS.md` pointers to state each one's trigger condition (so an agent reaches a `.agents/` file only for the task at hand), and added a `repo-consistency` test asserting every relative link in `AGENTS.md` resolves to an existing file.
- Guardrails for the release and triage workflows: `test/workflows.test.js` asserts no workflow names the runner-internal instance address (http://server:3000), uses a banned release action (`softprops/action-gh-release`), passes `tea` a flag it does not have, or contains invalid YAML; both workflows start with a preflight that curls the public instance so an unreachable host fails before checkout retries. Added `docker/README.md` reference in `.agents/repo-rules.md` and `.github/AGENTS.md`.
- Trimmed the global CHANGELOG rule in `~/.config/opencode/AGENTS.md` to a single line since the `changelog` skill already carries the format; the full rule lives in `.agents/repo-rules.md`.

### Fixes

- Fixed `yt-transcript/ytt.js` failing silently when `NODE_OPTIONS` is set (e.g. OpenChamber's path-normalization patch): yt-dlp runs its challenge-solving Node process with `--permission`, so an inherited `--import` makes it abort. The child environment passed to yt-dlp now strips `NODE_OPTIONS`. Also fixed the installed copy.
- Fixed the new link check to report the file and line number of each broken link (the first version split on a literal backslash-n and always reported line 1), and documented the trigger-first pointer convention in `AGENTS.md`.
- Fixed `test.yml` to include the required preflight step and git address rewrite per the repo's workflow rules, and bumped the patch version to 1.5.4 per the per-commit versioning rule.
- Fixed `release.yml` syntax: added `--login actions` to `tea releases create` (the `actions` login is the one created in the Login step), made the release-notes extraction use the tag's version instead of a hardcoded `1.5.0`, and corrected the job permission to `contents: write`.
- Corrected `.agents/issue-tracker.md` to the real `gt`/Gitea syntax: reading issue comments now goes through `gt issue comment list` (an issue's `comments` field is a count, not an array), the sub-issue/`--parent` commands `gt` has no equivalent for are gone with the wayfinder part-of edge moved to the map body, the invented `issue_dependencies` API endpoint is replaced by the genuine `gt issue edit --add-blocked-by` (a ticket stays blocked while any listed blocker is still open, since the dependency edge persists after the blocker closes), and the external-PR triage selector now uses Gitea's fork signal (`head` vs `base` owner) instead of GitHub's `author_association`.

## [1.5.0] - 2026-11-01

### New

- Verified release-and-publish mechanism; v1.5.0 release live on Gitea.
- Cut the first clean release with meta-structure block and ADR 0005.
- Added skill-flow guardrail to `AGENTS.md`.
- Resurrected `docs/adr/` as the permanent home for committed, sequential ADRs.
- Moved tasks to gitignored `docs/jira/` folder with flat task structure.
- Formalized yt-transcript caption policy (captions only, never transcribe audio) and removed environment variable support per ADR-0001/0002.
- Added comprehensive test suite (`test/`, `npm test`) covering config normalization, precedence, and caption policies.

### Fixes

- Fixed release workflow container address resolution and pinned checkout/release steps to public instance URL.
- Fixed triage-label workflow to use `tea` CLI instead of `gh` CLI.
