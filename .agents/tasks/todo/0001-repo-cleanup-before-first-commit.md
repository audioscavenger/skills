# Repo cleanup before first commit
Status: in progress. Private repo at E:\Gitea\skills, remote origin = gitea.derewonko.com/audioscavenger/skills.
## Context
Cloned upstream skills repo, deleted most skills, kept the bucket layout, kept yt-transcript under in-progress (stays beta). Working tree had ~140 deletions + edits staged against upstream history. Goal: clean private repo with only our own content and a single clean initial commit.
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
- ~/.config/opencode/skills keeps upstream skills? KEEP registered (handy reference; lives outside this repo).
- README.md identity? User edits (audioscavenger branding done).
- bro / define-goal / workflow-from-chats needed back? NO. imap-smtp-email not ours (global), not restored.
## Phase 1 - decide (user) [DONE]
- [x] Promote yt-transcript out of in-progress/ into tools/ or engineering/, or keep beta. -> keep beta
- [x] Keep or strip plugin/changeset infra. -> keep
- [x] Keep or strip .github/ workflows. -> keep
- [x] Decide whether ~/.config/opencode/skills keeps all of upstream skills. -> keep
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
## Phase 3 - commit (DONE)
Completed 2026-10-17: orphan commit 38a015a "Initial commit: private skills repo", branch renamed to main, force-pushed to origin (no backup branch; MIT does not require history).
Notes: force-with-lease because remote still has upstream history. Only do this after Phase 1/2 are done and you are happy with the tree. If you want to keep upstream history for reference, push to a backup branch first:
    git branch backup-matt-main
    git push origin backup-matt-main
## Phase 4 - live sync (user, optional)
- [ ] If you want skills from this repo live in ~/.agents/skills, either copy or symlink. link-skills.sh does this; keep or delete per Phase 1.

## Phase 5 - own publishing endpoint (low priority)
Goal: publish docs pages on the user's own blog (www.it-cooking.com, WordPress) instead of aihero.dev, with an update channel and remote endpoint configured.
- [ ] Decide final published URL scheme (e.g. https://www.it-cooking.com/skills-<skill-name>) and update CLAUDE.md docs-page rule accordingly.
- [ ] Update .agents/writing-docs.md: replace aihero.dev references with the new endpoint (already neutralized to gitea.derewonko.com/audioscavenger; needs the real blog URL).
- [ ] Set up the remote endpoint / update channel that the published docs and install flows point at (DNS, WordPress permalink structure, maybe a small API or feed).
- [ ] Re-sync any future docs pages against the new endpoint.
## Open questions
- .agents/adr/ removed: contained only upstream decision records. Recreate with our own ADRs when needed.
- Em-dash rule from CLAUDE.md still applies: no em dashes in prose.
- Plugin ships zero skills while yt-transcript stays in in-progress. Reconsider promoting when ready.
## Context carried from the throwaway session
- Identity: user audioscavenger, email dev@derewonko.com. Repo is private.
- yt-transcript skill details: invokes `yta.cmd --subs --dump "<URL>"`. Produces VTT at /tmp/subs.raw_<video_id>.en.vtt and plain-text transcript at /tmp/subs.<video_id>.en.txt, also prints transcript to stdout. English only. Depends on busybox, yt-dlp, node (auto-detected), and a Firefox cookie profile (auto-detected). No API key or credits. SKILL.md follows skill-creator rules: only name + description in frontmatter, pushy description, untrusted-content warning.
- Skill layout convention: own dev skills under ~/.agents/skills/ (global), shared/live skills under ~/.config/opencode/skills/ (global). yt-transcript is our own, so it lives in the repo and under ~/.agents/skills/tools/.
- Skill repo name idea: agent-skills (or eric-agent-skills) if published later.
- .gitignore is the heavy gitsync/Windows template; node_modules excluded. imap-smtp-email needs `npm install` after clone.
