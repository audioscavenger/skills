# Repo cleanup before first commit
Status: in progress. Private repo at E:\Gitea\skills, remote origin = gitea.derewonko.com/audioscavenger/skills.
## Context
Cloned mattpocock/skills, deleted most skills, kept the bucket layout, kept yt-transcript under in-progress (stays beta). Working tree currently has ~140 deletions + edits staged against Matt's history. Goal: clean private repo with only our own content and a single clean initial commit.
## Corrections from earlier session
1. OpenChamber scans recursively both ~/.agents/skills/ and ~/.config/opencode/skills/, so yt-transcript is registered fine. Move it to ~/.agents/skills/tools/yt-transcript (done).
2. Original skills (ask-matt, bro, define-goal, free-model-selection, imap-smtp-email, workflow-from-chats) are in ~/.config/opencode/skills/ (global). Our own dev skills live under ~/.agents/skills/ (also global). No data loss.
3. ask-matt exists at ~/.config/opencode/skills/engineering/ask-matt/SKILL.md. docs/agents/triage-labels.md restored. Repo moved to E:\Gitea\skills. link-skills.sh kept but not used.
4. package.json updated by user.
5. Commit command provided at the end of this plan.
6. imap-smtp-email is NOT ours: it is a global skill from another catalog (OpenChamber's), installed in ~/.config/opencode/skills. Do not restore it into this repo.
## Decisions (Phase 1, resolved)
- Promote yt-transcript out of in-progress? NO. Keep beta in in-progress/. (Promoted set is currently empty; plugin ships no skills until we promote one.)
- Keep or strip plugin/changeset infra? KEEP (.claude-plugin/, .changeset/, scripts/sync-plugin-version.mjs) for future publishing.
- Keep or strip .github/ workflows? KEEP.
- ~/.config/opencode/skills keeps Matt's skills? KEEP registered (handy reference; lives outside this repo).
- README.md identity? User edits (audioscavenger branding done).
- bro / define-goal / workflow-from-chats needed back? NO. imap-smtp-email not ours (global), not restored.
## Phase 1 - decide (user) [DONE]
- [x] Promote yt-transcript out of in-progress/ into tools/ or engineering/, or keep beta. -> keep beta
- [x] Keep or strip plugin/changeset infra. -> keep
- [x] Keep or strip .github/ workflows. -> keep
- [x] Decide whether ~/.config/opencode/skills keeps all of Matt's skills. -> keep
- [x] Update README.md identity. -> done (audioscavenger)
- [x] Confirm bro, define-goal, workflow-from-chats not needed back. -> confirmed; imap-smtp-email not ours
## Phase 2 - agent
- [x] Update yt-transcript SKILL.md description to trigger proactively when a YouTube URL appears in any task (implement/refactor/fix/explain as shown in the video), not only explicit "transcript" requests. Update both repo source and live copy. (live copy is now a symlink, so repo edit covers it)
- [x] Rebrand .claude-plugin/plugin.json and marketplace.json (name, author, repo, URLs); set skills array to promoted set (empty for now).
- [x] Fix dead references in CLAUDE.md (ask-matt path updated to global; triage-labels.md and all linked files verified present).
- [x] Verify package.json name/description/repository (audioscavenger-skills, Eric Derewonko, gitea.derewonko.com/audioscavenger/skills).
- [ ] Stage all deletions + edits.
- [ ] Verify .gitignore is not hiding wanted files or tracking junk (node_modules excluded).
- [ ] Run claude plugin validate if plugin infra kept.
## Phase 3 - commit (user runs when ready)
From E:\Gitea\skills:
    git checkout --orphan clean-main
    git rm -rf .
    git add -A
    git commit -m "Initial commit: private skills repo"
    git branch -M main
    git push --force-with-lease origin main
Notes: force-with-lease because remote still has Matt's history. Only do this after Phase 1/2 are done and you are happy with the tree. If you want to keep Matt's history for reference, push to a backup branch first:
    git branch backup-matt-main
    git push origin backup-matt-main
## Phase 4 - live sync (user, optional)
- [ ] If you want skills from this repo live in ~/.agents/skills, either copy or symlink. Matt's link-skills.sh does this; keep or delete per Phase 1.
## Open questions
- .agents/adr/ holds Architecture Decision Records (one file per decision: context + decision + consequences), numbered sequentially. Not a changelog; the dated "Update" sections appended to ADR 0002 are amendments to that decision, not release notes. Decision: keep the folder and ADR 0002 (still governs the plugin infra we kept); drop ADR 0001 (Matt's setup-matt-pocock-skills pointer split no longer applies). Replace content with our own ADRs over time.
- Em-dash rule from CLAUDE.md still applies: no em dashes in prose.
- Plugin ships zero skills while yt-transcript stays in in-progress. Reconsider promoting when ready.
## Context carried from the throwaway session
- Identity: user audioscavenger, email dev@derewonko.com. Repo is private.
- yt-transcript skill details: invokes `yta.cmd --subs --dump "<URL>"`. Produces VTT at /tmp/subs.raw_<video_id>.en.vtt and plain-text transcript at /tmp/subs.<video_id>.en.txt, also prints transcript to stdout. English only. Depends on busybox, yt-dlp, node (auto-detected), and a Firefox cookie profile (auto-detected). No API key or credits. SKILL.md follows skill-creator rules: only name + description in frontmatter, pushy description, untrusted-content warning.
- Skill layout convention: own dev skills under ~/.agents/skills/ (global), shared/live skills under ~/.config/opencode/skills/ (global). yt-transcript is our own, so it lives in the repo and under ~/.agents/skills/tools/.
- Skill repo name idea: agent-skills (or eric-agent-skills) if published later.
- .gitignore is the heavy gitsync/Windows template; node_modules excluded. imap-smtp-email needs `npm install` after clone.
- Matt's engineering-flow skills (code-review, tdd, to-spec, etc.) are available in the live skills dir and can be used in the next session.
- The next session should load skill-creator and/or the writing-for-agents skill when editing SKILL.md files.===ADR1===
# Explicit `/setup-matt-pocock-skills` pointer only for hard dependencies
Engineering skills depend on per-repo config (issue tracker, triage label vocabulary, domain doc layout) seeded by `/setup-matt-pocock-skills`. Some skills cannot meaningfully function without that config: they have to publish to a specific issue tracker or apply a specific label string. Others only use it to sharpen output (vocabulary, ADR awareness) and degrade gracefully without it.
We split these into **hard-dependency** and **soft-dependency** skills:
- **Hard dependency** (`to-tickets`, `to-spec`, `triage`): include an explicit one-liner: _"… should have been provided to you; run `/setup-matt-pocock-skills` if not."_ Without the mapping, output is wrong, not just fuzzy.
- **Soft dependency** (`diagnose`, `tdd`, `improve-codebase-architecture`): reference "the project's domain glossary" and "ADRs in the area you're touching" in vague prose only. If the docs aren't there, the skill still works; output is just less sharp.
The split keeps soft-dependency skills token-light and avoids cargo-culting the setup pointer into places where it isn't load-bearing.
===ADR2===
# Ship the skill set as a native Claude Code plugin; defer a native Codex plugin
These skills have always been installable via [skills.sh](https://skills.sh/mattpocock/skills) (`npx skills add mattpocock/skills`), which copies editable skill files into a user's project across Claude Code, Codex, and other Agent-Skills-standard harnesses. A recurring request is a **plug-and-play** distribution: subscribe to the set as a read-only, always-current bundle you don't edit, rather than a fork you own. That is exactly what native plugin systems provide.
We ship a native **Claude Code plugin** and, for now, **defer** a native **Codex plugin**. The split is forced by how each ecosystem's plugin manifest selects skills, against this repo's bucketed layout.
## The constraint: bucketed skills vs. single-path selection
Skills live in bucket folders under `skills/`: `engineering/` and `productivity/` are **promoted** (shipped); `misc/`, `personal/`, `in-progress/`, and `deprecated/` are **not**. A plugin must expose only the promoted set, which spans two of those bucket folders.
- **Claude Code**: `.claude-plugin/plugin.json` accepts `skills` as an **array of explicit skill-directory paths**. We list the promoted skills one by one, exclude everything else with zero ambiguity, and add `.claude-plugin/marketplace.json` so the repo is its own single-plugin marketplace. Verified end to end: `claude plugin validate . --strict` passes, and `marketplace add` → `install` resolves all promoted skills.
- **Codex**: `.codex-plugin/plugin.json` accepts `skills` only as a **single path string** (arrays are rejected with `missing or invalid plugin.json`), and Codex discovers `SKILL.md` files recursively under it. There is no way to name two bucket folders, or to curate a subset, from one path. Two escape hatches were tested and rejected:
  - Pointing at `./skills/` would also ship `deprecated/`, `in-progress/`, `personal/`, and `misc/`: retired, draft, and personal skills we deliberately don't promote.
  - A curated flat directory of **symlinks** into the buckets does not survive install: Codex copies the plugin tree into its cache and **drops symlinks**, so the skills arrive empty.
The only robust ways to give Codex a single promoted-only path are (a) **restructure** so `skills/` contains only promoted skills (moving the non-promoted buckets out, a large blast radius across `CLAUDE.md`, `scripts/link-skills.sh`, the bucket READMEs, and the local dev workflow that relies on `in-progress/` and `personal/`), or (b) **commit duplicate copies** of promoted skills into a flat directory (a sync burden and a second source of truth). Both are structural decisions, not something to bundle into shipping the Claude plugin. This is very likely the original, half-remembered reason a plugin wasn't shipped earlier: the manifest formats didn't cleanly express a curated subset of a bucketed repo.
## Decision
- Ship the **Claude Code plugin** now (`.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json`), curated to the promoted set, as the headline v1.2 deliverable.
- Keep **skills.sh** as the universal installer: it already serves Codex and other harnesses today, so no Codex user is left without an install path.
- **Defer** the native Codex plugin until we decide between restructuring `skills/` to promoted-only vs. committing a generated flat copy. Revisit when Codex either supports a `skills` array / include-list or preserves symlinks on install.
## Invariants this creates
- Every promoted skill has an entry in `.claude-plugin/plugin.json`'s `skills` array (this already stood as a `CLAUDE.md` rule; it now also gates the plugin's contents).
- `.claude-plugin/plugin.json`'s `version` tracks `package.json`'s version: bump both together on release. Claude uses the plugin `version` to decide when installed users see an update.
## Update, 2026-08-05
`mattpocock-skills` was accepted into **Claude Code's official marketplace** (configured name `claude-plugins-official`, source repo `anthropics/claude-plugins-official`), which every Claude Code install has by default. `claude plugins install mattpocock-skills` is now the documented route, and the `marketplace add` → `install` path above is superseded. The install wording lives in [.agents/install-block.md](../install-block.md).
The official listing points at this repo's git URL and reads `.claude-plugin/plugin.json` directly, so it does not depend on `.claude-plugin/marketplace.json`. That file is retained only as a fallback for installing the repo directly (an unreleased commit, or a fork).
Verified 2026-08-05, on Claude Code 2.1.222, against the live listing:
- `claude plugins install mattpocock-skills` resolves with no marketplace added first, and reports `mattpocock-skills@claude-plugins-official`.
- `claude plugin details mattpocock-skills` then reports version 1.2.0 and loads the promoted skills.
- The listing's `source` is `{"source": "url", "url": "https://github.com/mattpocock/skills.git", "sha": …}`: the **sha is pinned**, so a release reaches installed users when that pin moves, not the moment we tag. At the time of writing the pin sits two commits behind `main`, which is why it lists 22 skills rather than the 24 in `plugin.json`.
- The in-session `/plugin install mattpocock-skills` was **not** exercised: `/plugin` is unavailable in headless (`claude -p`) sessions. It runs the same resolver as the CLI, and the documented example form is `/plugin install <name>@claude-plugins-official`.
## Update, 2026-10-07
The Codex constraint above no longer holds. Codex `main` accepts a `skills` string array and falls back to `.claude-plugin/` when there is no `.codex-plugin/` ([manifest.rs](https://github.com/openai/codex/blob/main/codex-rs/core-plugins/src/manifest.rs)). Codex still drops symlinks.
On Codex 0.161.0, the `@mattpocock` marketplace install loads the promoted model-invoked skills and nothing from `misc/` or `in-progress/`. Copilot CLI reads the same manifests and reports "Installed 27 skills".
## Update, 2026-10-08: managed installs first
`@mattpocock` is now the lead route on Codex, Copilot and VS Code, at the cost of a one-time opt-in on Copilot. Claude Code stays on `claude-plugins-official`, as in the 2026-08-05 update, because it auto-updates by default and needs no `marketplace add`.
The version invariant above now applies to every managed route. `npm run version` already keeps it by running `scripts/sync-plugin-version.mjs`. `marketplace.json` has no `version` field, so it can't drift.
