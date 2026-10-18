# Restore marketplace-style install instructions (when published)

Status: not started. Low priority; depends on publishing skills to a marketplace.

## Context

README installation was switched to manual-only (pull from repo) because the repo is private and ships no promoted skills yet. The previous multi-agent install block (Claude Code plugin, Codex, Copilot, Gemini, skills.sh) was backed up to `.agents/install-block-published-backup.md`.

## Goal

When skills are promoted and the repo is published to a marketplace, restore the rich install instructions from the backup and wire up the update channel + remote endpoint.

## Tasks

- [ ] Promote at least one skill (see 0003) so the plugin ships something.
- [ ] Publish repo / register in Claude Code official marketplace (or own marketplace).
- [ ] Run `claude plugin validate . --strict` on `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` (non-breaking; no Claude CLI installed, validate when available).
- [ ] Restore `.agents/install-block-published-backup.md` content into README "Installation" section.
- [ ] Reconcile with .agents/install-block.md (canonical install block) and .claude-plugin manifests.
- [ ] Set up update channel + remote endpoint (see 0002).