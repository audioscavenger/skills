# Wiki

Interlinked record of decisions and recurring problems. Claims are dated. Claims about code cite the commit or working-tree state they were true at.

## Decisions

- [yt-transcript caption adoption](yt-transcript-caption-adoption.md) - on 2026-12-13 stopped a run from reporting "may have no captions" after yt-dlp downloaded them: 11-character id matching, a per-run caption directory adopted with a cross-volume copy fallback, honest failure reporting, and `--ytdlp-bin` for testability. Commit `527f41f`.

- [Changelog release guard](changelog-release-guard.md) - on 2026-11-25 chose a tag-push invariant over a main-push `unreleased.md` gate, plus the Windows spawn fix and a separate draft command.

- [2026-11-26 decisions: issues #61 through #67](2026-11-26-decisions.md) - on 2026-11-26 normalized Gitea release names to v-prefixed versions, moved release headline into release notes, added update-changelog trigger table and release branch, normalized SKILL.md frontmatter, hardened setup verification, added glossary entries, and corrected five published releases.

- [2026-11-26 implementation record: issues #69 through #72](2026-11-26-decisions.md#implementation-record-2026-11-26) - on 2026-11-26 closed all four issues with `Reason: completed`, citing commits `1696ef7`, `7660be9`, `1e0402c`, and `18dd2f5e`, plus parent `npm run check` passing 91 tests at a clean tree.

- [2026-12-13 decisions: helper.cmd, issues #74 to #86](2026-12-13-helper-cmd.md) - on 2026-12-13 chose one entry point at the repository root, a single user-owned skills destination, `mklink` with junction fallback and reparse-point verification, pointers instead of skill copies in wired repositories, no npx skills integration, `helper.sh` kept but unextended, and the fork rebase as user run rather than scheduled. Records two corrected claims about skill discovery.
