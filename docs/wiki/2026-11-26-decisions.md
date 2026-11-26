# 2026-11-26 decisions: Gitea issues #61 to #67

## Context

On 2026-11-26, issues #61 through #67 opened in `audioscavenger/skills` on Gitea (`https://gitea.derewonko.com/audioscavenger/skills`). Issue #61 acts as the umbrella; issues #62 through #67 are its children. This page records the decisions captured in those issues in the repository's own words. It does not copy issue bodies and does not claim implementation status.

Issue URLs:

- #61: https://gitea.derewonko.com/audioscavenger/skills/issues/61
- #62: https://gitea.derewonko.com/audioscavenger/skills/issues/62
- #63: https://gitea.derewonko.com/audioscavenger/skills/issues/63
- #64: https://gitea.derewonko.com/audioscavenger/skills/issues/64
- #65: https://gitea.derewonko.com/audioscavenger/skills/issues/65
- #66: https://gitea.derewonko.com/audioscavenger/skills/issues/66
- #67: https://gitea.derewonko.com/audioscavenger/skills/issues/67

## Decisions recorded on 2026-11-26

- Release name (issues #61, #62, #67): decided 2026-11-26 that a Gitea Release name equals `v` plus the version (for example `v1.6.4`). A descriptive sentence is never used as the name.
- Release headline (issues #61, #62): decided 2026-11-26 that the Release headline becomes the first plain paragraph of the Release notes, before the New, Improvements, Fixes, and Misc groups. Versioned changelog files keep the headline only in `title` front matter; the generated index maps each version to its headline.
- update-changelog triggers and release flow (issues #61, #63): decided 2026-11-26 that the trigger table contains `bump X and ship`, `push and release`, and `push and ship`; an explicitly conflicting version is rejected; an omitted version defaults to a patch bump; tag push requires confirmation; the write-only branch remains available; the release branch covers promote, check, bump, sync, commit, tag, and push tag.
- SKILL.md frontmatter (issues #61, #64): decided 2026-11-26 that every SKILL.md begins with four core fields in order: `name`, `description`, `license: MIT`, `compatibility: opencode`. Optional invocation fields follow. `compatibility: opencode` remains a non-blocking hint.
- Setup verification (issues #61, #65): decided 2026-11-26 that release helper scripts remain in both the repository working location and the setup asset templates; setup verification gains explicit existence checks for every installed helper; `sync-version` is guarded or removed when the target repository has no plugin manifest.
- Glossary vocabulary (issues #61, #66): decided 2026-11-26 that the glossary gains entries for Release name, Release headline, and Release notes, with no YouTube references.
- Published release corrections (issues #61, #67): decided 2026-11-26 that five published Gitea releases (`v1.5.33`, `v1.5.34`, `v1.6.0`, `v1.6.1`, `v1.6.4`) are corrected in place through the Gitea MCP, with bullets preserved and no changelog entry.

## Release flow detail for issue #63

The write-only branch stays available for drafting notes in `changelog/unreleased.md`. It never cuts a Release. The release branch follows one path: promote, check, bump, sync, commit, tag, and push tag. `bump X and ship` releases at `X`. `push and release` and `push and ship` default to a patch bump. An explicit version that conflicts with the package version or with another named version is rejected. Tag push waits for confirmation that names the exact tag and the public Release it creates.

## Working-tree note

Working tree at commit `919ae8e92c04ab231a56e17b44b730fe6b5a74c7` (2026-11-26) contained partial edits related to frontmatter and glossary changes. Run `git diff` against that commit for the exact uncommitted state. This page does not state that any issue above is complete.

## Superseded

- None recorded as of 2026-11-26.

## Implementation record (2026-11-26)

On 2026-11-26, issues #69 through #72 were closed with `Reason: completed`. Issue URLs:

- #69: https://gitea.derewonko.com/audioscavenger/skills/issues/69
- #70: https://gitea.derewonko.com/audioscavenger/skills/issues/70
- #71: https://gitea.derewonko.com/audioscavenger/skills/issues/71
- #72: https://gitea.derewonko.com/audioscavenger/skills/issues/72

Implementation commits recorded on 2026-11-26:

- `1696ef776dd079aa55da751b6a3d309e32478f3c` (`1696ef7`) captured published Gitea Release evidence for issue #69.
- `7660be965b8cd8d4101dfdf40f7b1a8c6f1f3659` (`7660be9`) aligned changelog test copies and setup verification for issue #70.
- `1e0402c0d9217a1b5f29ba6438d6cf912d5666e0` (`1e0402c`) corrected the update-changelog version rule and tag-only Release branch for issue #71.
- `18dd2f5e5256a631f88e579c35e1dfe83600363f` (`18dd2f5e`) pinned settled review scope and skill declarations for issue #72.

At commit `18dd2f5e5256a631f88e579c35e1dfe83600363f` on 2026-11-26, the parent recorded a clean working tree and `npm run check` passing 91 tests.
