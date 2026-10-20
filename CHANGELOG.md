# audioscavenger-skills

## Unreleased

- Fixed triage-label workflow to use tea CLI instead of gh CLI for Gitea Actions compatibility: installs the tea binary on the fly with `curl`, authenticates via the built-in GITEA_TOKEN, and adds the needs-triage label to newly opened issues.
- Uses the `gitea/runner-images:ubuntu-latest-slim` image (node:20-bookworm-slim) which provides bash and node but not curl/git, so the workflow installs them with `apt-get` before downloading tea.
- Hardcoded the tea binary URL and instance URL in the workflow steps for reliability, avoiding environment variable interpolation issues.
- The workflow now runs successfully with three steps:
  1. `Install runtime dependencies` (curl and git via apt-get)
  2. `Install Tea CLI` (download tea v0.16.0 and install)
  3. `Login to Tea` (authenticate and add the needs-triage label)
- Verified end-to-end: run 810 succeeded and multiple test issues received the needs-triage label automatically.
- Initial private repo: cleaned upstream skills repo down to yt-transcript (beta) plus bucket layout and plugin infra.
- Dropped upstream ADR 0001; kept plugin infra (Claude plugin, changesets, workflows) for future publishing.
- Rebranded plugin.json / marketplace.json / package.json to audioscavenger.
- Patched scripts/link-skills.sh to prefer busybox ln on Windows.
- Replaced LICENSE copyright holder with Eric Derewonko.
- Ran /setup-matt-pocock-skills: added `## Agent skills` block to CLAUDE.md; wrote docs/agents/issue-tracker.md (local markdown under .scratch/) and docs/agents/domain.md (single-context); confirmed docs/agents/triage-labels.md already carries the five default labels unchanged.
- Added `issue-tracker-gitea.md` to `setup-matt-pocock-skills` (Gitea issue tracker via the `tea` CLI) and listed Gitea as an issue-tracker option in its SKILL.md, ahead of a PR to mattpocock/skills.
- Switched this repo's issue tracker from local markdown to Gitea (tea CLI); rewrote docs/agents/issue-tracker.md and updated the CLAUDE.md Agent skills block.
- Moved `setup-matt-pocock-skills` from `skills/in-progress/` to `skills/engineering/`; added it to plugin.json skills array, top-level README.md, and wrote docs/engineering/setup-matt-pocock-skills.md.
- README.md notes this repo temporarily hosts a modified `setup-matt-pocock-skills` (Gitea/`tea` support) pending acceptance at mattpocock/skills#1300; to be removed and replaced by the upstream skill once merged.
- Added the one-step Claude Code own-marketplace install (`/plugin install audioscavenger-skills --marketplace https://gitea.derewonko.com/audioscavenger/skills.git`) to install-block.md (canonical) and README.md; retest queued in task 0002.
- Finished task 0001: dropped Matt's skill reference from plugin.json (ships exactly one skill, yt-transcript); rewrote README.md to remove Matt's storyline and focus on the existing plugin (yt-transcript) and manual install instructions.
- Wired up the orphaned `scripts/sync-plugin-version.mjs`: it existed to keep `.claude-plugin/plugin.json`'s version equal to `package.json`'s, but nothing called it (its header claimed it ran after `changeset version`, and the tool is not installed). Now exposed as `npm run sync-version` and `npm run check-version`, and `check-version` runs as part of `npm test`, so a version bump in one file without the other fails the suite instead of publishing a stale manifest.
- Formalized yt-transcript's caption policy as the tool's stated contract: it downloads captions that already exist (author's own first, YouTube's auto-generated as fallback, machine-translated tracks excluded) and never transcribes audio. Encoded in `buildYtdlpArgs`, documented in the file header, `SKILL.md` and `docs/tools/yt-transcript.md`, and recorded in ADR-0002.
- Removed all environment variables and `.env` support from yt-transcript: settings now resolve as command line > `config.json` > built-in default only, per ADR-0001. The skill was never published, so the `YTT_STORAGE_DIR`/`YTT_OUTPUT_DIR` env vars, the `.env` migration path and its legacy key spellings were compatibility with nothing and are gone.
- yt-transcript config defaults are now materialized on first run (the resolved storage path is written into `config.json` rather than left null), so the file is self-describing and editable by hand like any other skill's config.
- Fixed four ways `ytt.js` silently corrupted `~/.config/yt-transcript/config.json`, all caused by each setting having two or three writers where the last one won: a configured `profile` was discarded whenever a `browsers` array existed; a `YTT_OUTPUT_DIR` in the file was wiped every run by the `"storageDir": null` the tool itself had written; the legacy `lang` alias beat the canonical `defaultLang`; and any key the tool did not own (hand edits, future options) was deleted on every run. `normalizeConfig` now has one writer per field and preserves foreign keys on write-back.
- Documented the yt-transcript settings precedence in the file header, `SKILL.md` and `docs/tools/yt-transcript.md`, and extracted it into a pure `resolveSettings` so the order is pinned by tests rather than by whoever happens to be running the tool.
- Added the repo's first tests (`test/`, `npm test`, Node's built-in runner, no dependencies): 28 tests covering config normalization, the precedence tiers, the caption policy, and end-to-end CLI runs against a sandboxed home. The ones that pin the fixes above fail against the pre-fix code and are labelled as regressions.
- deslop `ytt.js`: removed a byte-identical shadowing copy of `videoIdFromUrl` inside `main`, used the already-declared `DEFAULT_STORAGE` instead of recomputing the path, dropped an unreachable branch, replaced an `Array.splice` that existed only to insert `--sub-langs` in the right position, and made the profile detector injectable so the config layer is testable.
- Corrected three documentation claims that contradicted the code: `docs/tools/yt-transcript.md` claimed there is no `--lang` option (there is), both it and `SKILL.md` listed `busybox` as a runtime dependency (the tool never invokes it; only `scripts/link-skills.sh` does), and `SKILL.md` said playlists are not transcribed (they are expanded and each video is).
- Added ADR-0001 (config.json only, no environment variables) and ADR-0002 (captions only, never transcribe audio), and the **Transcript** / **Caption track** / **Author captions** / **Auto-generated captions** vocabulary to `GLOSSARY.md`.
- Added the model-invoked `changelog` skill under `in-progress/`, and used it on this repo. It writes a project's CHANGELOG entries in that project's own established format rather than imposing a template, so the house layout (Bugs / Ideas / Unreleased / Released, version stamped at release, indented detail under a one-line summary) travels to every project without being copied into each one.
- Moved the repo's agent instructions out of `CLAUDE.md` and into `AGENTS.md`, leaving `CLAUDE.md` as an `@AGENTS.md` import. Both files existed, so each harness read a different one: OpenCode reads `AGENTS.md` (which held only the text "CLAUDE.md") and ignores `CLAUDE.md`, while Claude Code reads `CLAUDE.md` and ignores `AGENTS.md`. The repo's 42 lines of conventions were therefore invisible to OpenCode. A git symlink was not an option: `core.symlinks=false` here, so it would check out as a plain text file containing the target path.
- Repointed the global `AGENTS.md` CHANGELOG rule at the `changelog` skill, so the trigger is always in context rather than depending on a model choosing to consult the rule.
- **Deleted `docs/` folder entirely.** A docs page per skill is only created on demand when the skill's `SKILL.md` cannot carry the explanation. Moved ADRs to `.agents/tasks/adr/` numbered 0006/0007, agent rules (`issue-tracker.md`, `triage-labels.md`, `domain.md`) to `.agents/`, and linked the `README.md` to `SKILL.md` for yt-transcript.
- **Deleted `skills/engineering/` and `skills/in-progress/` buckets.** Moved the `changelog` skill to `skills/productivity/`. The three active buckets are `tools/`, `productivity/`, and `operations/` only. Fixed references to `engineering/`, `in-progress/`, `misc/`, and `deprecated/` throughout: updated `.agents/repo-rules.md` with the three-bucket layout, simplified `scripts/link-skills.sh`, removed marketplace.json category "engineering", cleaned `.agents/install-block-published-backup.md`, and updated task `0005` stub.
- **Added `.agents/tasks/.task_counter`** (initialized to `0012`) and a `README.md` in `.agents/tasks/` that documents the numbering convention, with ADRs sharing the task sequence numberspace.
- **Added `.agents/issue-tracker.md`, `.agents/triage-labels.md`, `.agents/domain.md`** with agent-facing content, and updated `AGENTS.md` to point at them.
- **Created `.github/workflows/release.yml`** that triggers on `v*` tags, syncs the manifests, and creates a Gitea release. Regular commits bump the patch version only; releases are tag-pushed.

## Released- **Resurrected `docs/adr/` as the permanent home for ADRs.** They are committed,
  strictly sequential (`0001`, `0002`), and carry `Status:` / `Date:` headers.
  ADRs never reference task numbers.
- **Moved tasks to `.agents/jira/`, gitignored.** Flat folder; sequential
  numbering; completed tasks deleted after CHANGELOG entry; `.agents/tasks.md`
  documents the mechanic.
- **Added ADR consistency tests** to `test/repo-consistency.test.js`: sequential
  numbering, Status/Date headers present, no task references in ADR content.
