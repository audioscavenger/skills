# Improve yt-transcript and publish it as a tool

Status: not started. Repo: E:\Gitea\skills, remote origin = gitea.derewonko.com/audioscavenger/skills. Only skill currently in the repo (beta, under skills/in-progress/).

## Context

yt-transcript is the sole skill in the repo and stays in in-progress/ (beta, public on purpose, feedback wanted). It is not promoted, so the plugin ships zero skills. Promoting it requires improving it first and deciding where it lands (tools/ or engineering/). The skill currently wraps a local `ytt.cmd` (yt-dlp based) that reads browser cookies from a Firefox profile.

## Goal

Improve yt-transcript and publish it as a promoted tool, so the plugin ships at least one skill. Prefer a Node-based implementation over the shell wrapper where feasible.

## Tasks

- [x] Review yt-transcript SKILL.md for robustness (triggering, description accuracy, invocation rules). (description updated to trigger on any YouTube URL; Testing section added)
- [x] Review the ytt.cmd tool for robustness (trimmed to transcript-only; removed --lang so it uses the video's own language (original or auto CC); smoke-tested on jNQXAC9IVRw).
- [ ] Decide target bucket: tools/ (tool-like, not flow-specific) vs engineering/. tools/ already has a README describing it.
- [ ] Move/promote from in-progress/ to the chosen bucket and update bucket READMEs.
- [ ] Add entry to top-level README.md (promoted buckets group into User-invoked / Model-invoked).
- [ ] Add entry to .claude-plugin/plugin.json skills array.
- [ ] Create docs page under docs/<bucket>/yt-transcript.md per .agents/writing-docs.md (4 sections).
- [ ] Update ask-matt router if it references yt-transcript.
- [ ] Bump version (package.json + plugin.json via npm run version) and push.

## Implementation phases (yt-dlp / Node)

1. Check whether yt-dlp is available as an npm module (e.g. a yt-dlp wrapper package) and whether it can fetch subtitles + cookies from the OS without a separate binary.
2. If (1) is possible: add the dependency to package.json (dev/prod as appropriate) and document install.
3. If (1) is possible: plan a phase to extract the necessary logic from ytt.cmd and translate it to JavaScript (Node), keeping the same idea: pull cookies from the user's browser, auto-detect ffmpeg and node (node is the runtime, so rely on process/os env), download VTT + plain-text transcript, print transcript to stdout.
4. If (1) is possible: plan a JSON config file (like imap-smtp-email's ~/.config/mail-skills/.env pattern) stored under ~/.config/yt-transcript/ (or similar) so the user can edit browser list, cookie profile paths, and detected binary paths. Auto-generate defaults on first run; allow manual override.

## Claude validation (optional / non-breaking)

- Claude Code CLI is not installed on this machine and will not be in the near future. Do not require `claude plugin validate`. Any Claude-specific step (plugin manifest validation, marketplace listing) must be optional and must not block promoting or using the skill. Keep manifests valid by construction (hand-check JSON) instead of relying on the CLI.

## Notes

- Reconsider promoting only when ready (carried from cleanup plan).
- Plugin ships zero skills while yt-transcript stays in in-progress.
- Depends on: publishing endpoint decision (0002) only if docs pages are to be published.