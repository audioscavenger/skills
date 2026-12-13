# Task 0005: Submit skills to skills.sh

**Status:** Blocked
**Date:** 2026-10-18

Low priority; depends on having at least one promoted skill (see 0003).

## Context

skills.sh (`npx skills add ...`) is the universal installer that copies editable skill files into a user's project. Publishing there makes skills installable for agents without a managed plugin (Cursor, OpenCode, Devin, Windsurf, amp, pi, etc.).

## Goal

Get this repo's promoted skills listed and installable via skills.sh.

## Notes

- Blocked as of 1.5.0 (2026-10-20): prerequisite is the owner's GitHub-mirror decision, which is deferred until later. The route is marked deferred in .agents/install-block.md (see the Status section there).
- skills.sh serves every skill in the repo, so keep in-progress/ and misc/ out of the promoted surface or accept they ship too.
- Once a skill is promoted (e.g., 0003), submit it to skills.sh.
- After submission, test end-to-end install on a non-Claude agent (OpenCode) and document the command in README.
- Add update instructions (`npx skills@latest update`) to README once published.
- Related: 0003 (promote yt-transcript), 0004 (restore marketplace install instructions).
