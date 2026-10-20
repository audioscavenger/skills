# audioscavenger-skills

## Unreleased

- Built a custom tea-enabled runner image (`docker/runner-tea`, based on `gitea/runner-images:ubuntu-latest`) with `tea` baked in; added `docker/README.md` with build/push/switch instructions. Switched both workflows to the new image and dropped the per-run `apt-get` and tea download steps.
- Fixed `release.yml` syntax: added `--login actions` to `tea releases create` (the `actions` login is the one created in the Login step), made the release-notes extraction use the tag's version instead of a hardcoded `1.5.0`, and corrected the job permission to `contents: write`.

## Released

- 1.5.1 - Closeout: deleted the completed 0011 task file from .agents/jira/ (release-and-publish mechanism verified by run 821 green; v1.5.0 release live on Gitea). First clean release shipped successfully with package.json 1.5.0 matching the tag.

- 1.5.0 - Cut the first clean release: one release commit carrying the meta-structure block, ADR 0005 (release anchor and publishing strategy), the Release and Publishing surface glossary terms, the README install routes trimmed to the ones verified on public Gitea, and the nine foreign tags deleted locally and on Gitea; verified on the Gitea releases page
- 1.5.0 - Fixed the release workflow before the first cut could be verified: the slim runner image has no git, so the checkout action fell back to an archive download that could not resolve the instance host (getaddrinfo ENOTFOUND server, run 816). Added the proven triage-label first step (install curl/git and the tea CLI) to release.yml and re-pointed the v1.5.0 tag at this fixed commit. The runner's internal address (http://server:3000) still does not resolve from the job container (run 817: Could not resolve host: server), so the checkout and release steps are pinned to the public instance URL (GITHUB_SERVER_URL / GITHUB_API_URL).
- 1.5.0 - Added skill-flow guardrail to AGENTS.md: after a grilling session that reaches shared understanding, always offer `to-spec` next (then `to-tickets` for multi-session work) before any implementation
- 1.5.0 - Marked "Considered options" section in ADR 0003 as deprecated (format no longer used)
- 1.5.0 - Added ADR 0004 documenting current project meta-structure: docs/adr for committed ADRs, .agents/jira/ for flat meta-tasks (no counter file), and tests/ maintained with skill additions
- 1.5.0 - Normalized the open task files in .agents/jira/ to the ADR-style header (`# Task NNNN:`, `**Status:**`, `**Date:**`) and merged their `## Tasks` checklists into `## Notes`
- 1.5.0 - Deleted five completed or superseded task files from .agents/jira/ (0001, 0008, 0009, 0010, 0012); their outcomes were already in CHANGELOG.md, and 0012's plan (counter file, .agents/tasks/{todo,done}/) was rejected by the breaking changes
- 1.5.0 - Fixed .agents/repo-rules.md and .agents/tasks.md to state that task numbers are `max(existing) + 1` with gaps normal after a deletion, and that a task file carries Status and Date headers
- 1.5.0 - Fixed triage-label workflow to use tea CLI instead of gh CLI for Gitea Actions compatibility: installs the tea binary on the fly with `curl`, authenticates via the built-in GITEA_TOKEN, and adds the needs-triage label to newly opened issues.
- 1.5.0 - Uses the `gitea/runner-images:ubuntu-latest-slim` image (node:20-bookworm-slim) which provides bash and node but not curl/git, so the workflow installs them with `apt-get` before downloading tea.
- 1.5.0 - Hardcoded the tea binary URL and instance URL in the workflow steps for reliability, avoiding environment variable interpolation issues.
- 1.5.0 - The workflow now runs successfully with three steps:
  1. `Install runtime dependencies` (curl and git via apt-get)
  2. `Install Tea CLI` (download tea v0.16.0 and install)
  3. `Login to Tea` (authenticate and add the needs-triage label)
- 1.5.0 - Verified end-to-end: run 810 succeeded and multiple test issues received the needs-triage label automatically.
- 1.5.0 - Initial private repo: cleaned upstream skills repo down to yt-transcript (beta) plus bucket layout and plugin infra.
- 1.5.0 - Dropped upstream ADR 0001; kept plugin infra (Claude plugin, changesets, workflows) for future publishing.
- 1.5.0 - Rebranded plugin.json / marketplace.json / package.json to audioscavenger.
- 1.5.0 - Patched scripts/link-skills.sh to prefer busybox ln on Windows.
- 1.5.0 - Replaced LICENSE copyright holder with Eric Derewonko.
- 1.5.0 - Ran /setup-matt-pocock-skills: added `## Agent skills` block to CLAUDE.md; wrote docs/agents/issue-tracker.md (local markdown under .scratch/) and docs/agents/domain.md (single-context); confirmed docs/agents/triage-labels.md already carries the five default labels unchanged.
- 1.5.0 - Added `issue-tracker-gitea.md` to `setup-matt-pocock-skills` (Gitea issue tracker via the `tea` CLI) and listed Gitea as an issue-tracker option in its SKILL.md, ahead of a PR to mattpocock/skills.
- 1.5.0 - Switched this repo's issue tracker from local markdown to Gitea (tea CLI); rewrote docs/agents/issue-tracker.md and updated the CLAUDE.md Agent skills block.
- 1.5.0 - Moved `setup-matt-pocock-skills` from `skills/in-progress/` to `skills/engineering/`; added it to plugin.json skills array, top-level README.md, and wrote docs/engineering/setup-matt-pocock-skills.md.
- 1.5.0 - README.md notes this repo temporarily hosts a modified `setup-matt-pocock-skills` (Gitea/`tea` support) pending acceptance at mattpocock/skills#1300; to be removed and replaced with the upstream skill once merged.
- 1.5.0 - Added the one-step Claude Code own-marketplace install (`/plugin install audioscavenger-skills --marketplace https://gitea.derewonko.com/audioscavenger/skills.git`) to install-block.md (canonical) and README.md; retest queued in task 0002.
- 1.5.0 - Finished task 0001: dropped Matt's skill reference from plugin.json (ships exactly one skill, yt-transcript); rewrote README.md to remove Matt's storyline and focus on the existing plugin (yt-transcript) and manual install instructions.
- 1.5.0 - Wired up the orphaned `scripts/sync-plugin-version.mjs`: it existed to keep `.claude-plugin/plugin.json`'s version equal to `package.json`'s, but nothing called it (its header claimed it ran after `changeset version`, and the tool is not installed). Now exposed as `npm run sync-version` and `npm run check-version`, and `check-version` runs as part of `npm test`, so a version bump in one file without the other fails the suite instead of publishing a stale manifest.
- 1.5.0 - Formalized yt-transcript's caption policy as the tool's stated contract: it downloads captions that already exist (author's own first, YouTube's auto-generated as fallback, machine-translated tracks excluded) and never transcribes audio. Encoded in `buildYtdlpArgs`, documented in the file header, `SKILL.md` and `docs/tools/yt-transcript.md`, and recorded in ADR-0002.
- 1.5.0 - Removed all environment variables and `.env` support from yt-transcript: settings now resolve as command line > `config.json` > built-in default only, per ADR-0001. The skill was never published, so the `YTT_STORAGE_DIR`/`YTT_OUTPUT_DIR` env vars, the `.env` migration path and their legacy key spellings were compatibility with nothing and are gone.
- 1.5.0 - yt-transcript config defaults are now materialized on first run (the resolved storage path is written into `config.json` rather than left null), so the file is self-describing and editable by hand like any other skill's config.
- 1.5.0 - Fixed four ways `ytt.js` silently corrupted `~/.config/yt-transcript/config.json`, all caused by each setting having two or three writers where the last one won: a configured `profile` was discarded whenever a `browsers` array existed; a `YTT_OUTPUT_DIR` in the file was wiped every run by the `"storageDir": null` the tool itself had written; the legacy `lang` alias beat the canonical `defaultLang`; and any key the tool did not own (hand edits, future options) was deleted on every run. `normalizeConfig` now has one writer per field and preserves foreign keys on write-back.
- 1.5.0 - Documented the yt-transcript settings precedence in the file header, `SKILL.md` and `docs/tools/yt-transcript.md`, and extracted it into a pure `resolveSettings` so the order is pinned by tests rather than by whoever happens to be running the tool.
- 1.5.0 - Added the repo's first tests (`test/`, `npm test`, Node's built-in runner, no dependencies): 28 tests covering config normalization, the precedence tiers, the caption policy, and end-to-end CLI runs against a sandboxed home. The ones that pin the fixes above fail against the pre-fix code and are labelled as regressions.
- 1.5.0 - deslop `ytt.js`: removed a byte-identical shadowing copy of `videoIdFromUrl` inside `main`, used the already-declared `DEFAULT_STORAGE` instead of recomputing the path, dropped an unreachable branch, replaced an `Array.splice` that existed only to insert `--sub-langs` in the right position, and made the profile detector injectable so the config layer is testable.
- 1.5.0 - Corrected three documentation claims that contradicted the code: `docs/tools/yt-transcript.md` claimed there is no `--lang` option (there is), both it and `SKILL.md` listed `busybox` as a runtime dependency (the tool never invokes it; only `scripts/link-skills.sh` does), and `SKILL.md` said playlists are not transcribed (they are expanded and each video is).
- 1.5.0 - Added ADR-0001 (config.json only, no environment variables) and ADR-0002 (captions only, never transcribe audio), and the **Transcript** / **Caption track** / **Author captions** / **Auto-generated captions** vocabulary to `GLOSSARY.md`.
- 1.5.0 - Added the model-invoked `changelog` skill under `in-progress/`, and used it on this repo. It writes a project's CHANGELOG entries in that project's own established format rather than imposing a template, so the house layout (Bugs / Ideas / Unreleased / Released, version stamped at release, indented detail under a one-line summary) travels to every project without being copied into each one.
- 1.5.0 - Moved the repo's agent instructions out of `CLAUDE.md` and into `AGENTS.md`, leaving `CLAUDE.md` as an `@AGENTS.md` import. Both files existed, so each harness read a different one: OpenCode reads `AGENTS.md` (which held only the text "CLAUDE.md") and ignores `CLAUDE.md`, while Claude Code reads `CLAUDE.md` and ignores `AGENTS.md`. The repo's 42 lines of conventions were therefore invisible to OpenCode. A git symlink was not an option: `core.symlinks=false` here, so it would check out as a plain text file containing the target path.
- 1.5.0 - Repointed the global `AGENTS.md` CHANGELOG rule at the `changelog` skill, so the trigger is always in context rather than depending on a model choosing to consult the rule.
- 1.5.0 - **Deleted `docs/` folder entirely.** A docs page per skill is only created on demand when a skill's `SKILL.md` cannot carry the explanation. Moved ADRs to `.agents/tasks/adr/` numbered 0006/0007, agent rules (`issue-tracker.md`, `triage-labels.md`, `domain.md`) to `.agents/`, and linked the `README.md` to `SKILL.md` for yt-transcript.
- 1.5.0 - **Deleted `skills/engineering/` and `skills/in-progress/` buckets.** Moved the `changelog` skill to `skills/productivity/`. The three active buckets are `tools/`, `productivity/`, and `operations/` only. Fixed references to `engineering/`, `in-progress/`, `misc/`, and `deprecated/` throughout: updated `.agents/repo-rules.md` with the three-bucket layout, simplified `scripts/link-skills.sh`, removed marketplace.json category "engineering", cleaned `.agents/install-block-published-backup.md`, and updated task `0005` stub.
- 1.5.0 - **Added `.agents/tasks/.task_counter`** (initialized to `0012`) and a `README.md` in `.agents/tasks/` that documents the numbering convention, with ADRs sharing the task sequence numberspace.
- 1.5.0 - **Added `.agents/issue-tracker.md`, `.agents/triage-labels.md`, `.agents/domain.md`** with agent-facing content, and updated `AGENTS.md` to point at them.
- 1.5.0 - **Created `.github/workflows/release.yml`** that triggers on `v*` tags, syncs the manifests, and creates a Gitea release. Regular commits bump the patch version only; releases are tag-pushed.
- 1.5.0 - **Resurrected `docs/adr/` as the permanent home for ADRs.** They are committed,
  strictly sequential (`0001`, `0002`), and carry `Status:` / `Date:` headers.
  ADRs never reference task numbers.
- 1.5.0 - **Moved tasks to `.agents/jira/`, gitignored.** Flat folder; sequential
  numbering; completed tasks deleted after CHANGELOG entry; `.agents/tasks.md`
  documents the mechanic.
- 1.5.0 - **Added ADR consistency tests** to `test/repo-consistency.test.js`: sequential
  numbering, Status/Date headers present, no task references in ADR content.
