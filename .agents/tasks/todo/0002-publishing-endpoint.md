# Publishing endpoint on own blog (low priority)

Status: not started. Private repo at E:\Gitea\skills, remote origin = gitea.derewonko.com/audioscavenger/skills.

## Context

The repo's docs pages were originally published on aihero.dev (Matt's blog). The user owns www.it-cooking.com (WordPress) and www.derewonko.com (resume) and wants to publish docs pages there in the same style, with an update channel and remote endpoint configured.

## Goal

Publish skill docs pages on the user's own blog (www.it-cooking.com) instead of aihero.dev, with a working update channel and remote endpoint.

## Tasks

- [ ] Decide final published URL scheme (e.g. https://www.it-cooking.com/skills-<skill-name>) and update CLAUDE.md docs-page rule accordingly.
- [ ] Update .agents/writing-docs.md: replace the neutralized gitea.derewonko.com/audioscavenger references with the real blog URL.
- [ ] Set up the remote endpoint / update channel that the published docs and install flows point at (DNS, WordPress permalink structure, maybe a small API or feed).
- [ ] Re-sync any future docs pages against the new endpoint.
- [ ] Retest the Claude manifest validation once the README install line ships: `claude plugin validate . --strict`. Expect only the by-design CLAUDE.md-at-root warning to remain.

## Notes

- Low priority; only relevant once promoted skills exist (currently none; yt-transcript stays in in-progress).
- CLAUDE.md currently points docs URLs at gitea.derewonko.com/audioscavenger (neutral placeholder).