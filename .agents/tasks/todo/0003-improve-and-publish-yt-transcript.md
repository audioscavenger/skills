# Improve yt-transcript and publish it as a tool

Status: not started. Repo: E:\Gitea\skills, remote origin = gitea.derewonko.com/audioscavenger/skills. Only skill currently in the repo (beta, under skills/in-progress/).

## Context

yt-transcript is the sole skill in the repo and stays in in-progress/ (beta, public on purpose, feedback wanted). It is not promoted, so the plugin ships zero skills. Promoting it requires improving it first and deciding where it lands (tools/ or engineering/).

## Goal

Improve yt-transcript and publish it as a promoted tool, so the plugin ships at least one skill.

## Tasks

- [ ] Review yt-transcript SKILL.md and the yta.cmd tool for robustness (error handling, missing captions, auth/cookie failures, non-English videos).
- [ ] Decide target bucket: tools/ (tool-like, not flow-specific) vs engineering/. tools/ already has a README describing it.
- [ ] Move/promote from in-progress/ to the chosen bucket and update bucket READMEs.
- [ ] Add entry to top-level README.md (promoted buckets group into User-invoked / Model-invoked).
- [ ] Add entry to .claude-plugin/plugin.json skills array.
- [ ] Create docs page under docs/<bucket>/yt-transcript.md per .agents/writing-docs.md (4 sections).
- [ ] Update ask-matt router if it references yt-transcript.
- [ ] Run claude plugin validate . --strict (if CLI available).
- [ ] Bump version (package.json + plugin.json via npm run version) and push.

## Notes

- Reconsider promoting only when ready (carried from cleanup plan open question).
- Plugin ships zero skills while yt-transcript stays in in-progress.
- Depends on: publishing endpoint decision (0002) only if docs pages are to be published.