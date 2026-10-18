# Submit skills to skills.sh

Status: not started. Low priority; depends on having at least one promoted skill (see 0003).

## Context

skills.sh (`npx skills add ...`) is the universal installer that copies editable skill files into a user's project. Publishing there makes skills installable for agents without a managed plugin (Cursor, OpenCode, Devin, Windsurf, amp, pi, etc.).

## Goal

Get this repo's promoted skills listed and installable via skills.sh.

## Tasks

- [ ] Create a skills.sh account / claim the `audioscavenger` namespace (if required).
- [ ] Ensure promoted skills live under skills/engineering/ or skills/productivity/ (skills.sh serves every skill in the repo, including in-progress/misc; decide what to expose).
- [ ] Verify each SKILL.md has valid frontmatter (name + description) and passes skill-creator rules.
- [ ] Submit the repo (mattpocock-style: `npx skills add audioscavenger/skills`) and confirm listing on skills.sh/audioscavenger/skills.
- [ ] Test install end-to-end on at least one non-Claude agent (e.g. OpenCode) and document the command in README.
- [ ] Add update instructions (`npx skills@latest update`) to README once published.
- [ ] Re-run submission after promoting new skills.

## Notes

- skills.sh serves every skill in the repo, so keep in-progress/ and misc/ out of the promoted surface or accept they ship too.
- Related: 0003 (promote yt-transcript), 0004 (restore marketplace install instructions).