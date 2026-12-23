# ADR 0005: Release anchor and publishing strategy

**Status:** Superseded by user decision on 2026-12-18. The workflows were deleted. Release prep runs locally and the maintainer publishes via Gitea MCP `release_write`.
**Date:** 2026-10-20

## Context

The repo is public on Gitea, but its tag lineage was inherited from an
upstream copy (nine foreign tags), no release had ever been cut, and the
install docs named channels that cannot serve the repo from Gitea. The
release mechanism itself (the version rules, the v-tag gate, the release
workflow) was built, but nothing permanent recorded why the anchor is Gitea,
what a release is, and what publishing is deferred on.

## Decision

**Gitea is the public anchor for now.** The repo's public identity, the tag
lineage, and the releases page live on the owner's Gitea instance. Our tag
lineage starts at v1.5.0; the foreign tags inherited from the upstream copy
are deleted, locally and on the instance.

**A release is cut, not uploaded.** A release is the versioned artifact the
release produces from a v-tagged commit: the tag's number must
agree with the version in `package.json`, the plugin manifest is synced, and
the releases page presents that version. Ordinary commits publish nothing;
they bump the patch digit and move on.
The workflow was the only publisher, but it is superseded; the maintainer
publishes via Gitea MCP `release_write`.

**Publishing was deferred behind the GitHub decision; the mirror is now
live (2026-12-23).** A Gitea push mirror syncs refs and objects to
github.com/audioscavenger/skills. Release notes are not git objects, so the
release flow publishes the same title and notes on GitHub with
`gh release create` after the Gitea publish. Gitea stays the anchor. Every
install surface that depends on another host (a skills.sh listing, the
owner/repo install forms, the Copilot owner/repo route, official marketplace
registration) still stays deferred until that route is registered and
verified; the live mirror alone registers none of them.

**The vocabulary is pinned.** A release (the versioned artifact) and a
publishing surface (an external channel where a skill can be installed or
discovered without cloning the repo) are different things. Both terms are
defined in GLOSSARY.md, and the words are not used for each other.

## Consequences

- The README install section lists the routes that work from public Gitea
  today: the Claude Code own-marketplace command, the Codex git-URL
  marketplace command, VS Code install-from-source, the Gemini CLI command,
  and clone-plus-link as the universal fallback.
- The canonical install block (.agents/install-block.md) keeps the deferred
  routes, each marked deferred with route registration and verification as
  the prerequisite, so a future session restores them instead of rederiving
  them.
- The local work that tracks the publishing surfaces sits at Blocked with
  the mirror decision as the stated prerequisite; the release decision work
  itself is logged and closed once the first release is verified on the
  releases page.
- The first ordinary commit after the release bumps the patch digit, as the
  version rules in .agents/repo-rules.md already state.
