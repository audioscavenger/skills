# 2026-11-26 Decisions

## Issue #61: Normalize Gitea release names to v-prefixed versions and move the headline into the release body

- **Issue URL**: https://gitea.derewonko.com/audioscavenger/skills/-/issues/61
- **Date**: 2026-11-26
- **Problem**: Gitea release tiles show descriptive sentences where v-prefixed versions belong. Release names come from descriptive changelog titles, causing tile reads such as "Comments on code in Frontend" instead of "v1.6.4".
- **Solution**: Make release names exactly `v` plus version. Move release headline into release notes as the first plain paragraph before New, Improvements, Fixes, Misc. Versioned changelog files keep headline only in title front matter. Generated index maps version to headline.
- **Implementation**:
  - Release naming took the form `v` + version in every release location on Gitea as decided on 2026-11-26.
  - Headline becomes first plain paragraph of release notes.
  - update-changelog gains trigger table for `bump X and ship`, `push and release`, `push and ship`.
  - Tag push requires confirmation.
  - Helper scripts kept in both repo working and setup asset locations.
  - sync-version guarded/removed when no plugin manifest exists.
  - SKILL.md frontmatter normalizes to four fields: name, description, license: MIT, compatibility: opencode.
  - Glossary adds Release name, headline, notes without YouTube references.
  - Five published releases (v1.5.33, v1.5.34, v1.6.0, v1.6.1, v1.6.4) corrected manually; no changelog entry.

## Issue #62: Normalize Release name and move Release headline into Release notes

- **Issue URL**: https://gitea.derewonko.com/audioscavenger/skills/-/issues/62
- **Parent**: #61
- **What to build**: Generate changelog artifacts present each release name as v plus version and open release notes with headline as first plain paragraph before groups.
- **Acceptance criteria**:
  - Changelog library tests assert v-prefixed release name.
  - Changelog library tests assert release notes open with headline paragraph.
  - Generated index maps each version to its release headline.
  - Versioned changelog files keep headline only in title front matter.
  - No duplicate headline inside groups.

## Issue #63: Add update-changelog release trigger table and release branch

- **Issue URL**: https://gitea.derewonko.com/audioscavenger/skills/-/issues/63
- **Parent**: #61
- **What to build**: update-changelog cuts a release for agreed trigger phrases (`bump X and ship`, `push and release`, `push and ship`) and follows one release path while preserving write-only branch.
- **Acceptance criteria**:
  - Trigger table includes all three phrases.
  - Explicitly conflicting version rejected.
  - Omitted version defaults to patch bump.
  - Tag push requires confirmation.
  - Write-only branch remains available.
  - Release branch covers promote, check, bump, sync, commit, tag, push tag.

## Issue #64: Normalize SKILL.md frontmatter order across skills

- **Issue URL**: https://gitea.derewonko.com/audioscavenger/skills/-/issues/64
- **Parent**: #61
- **What to build**: Every SKILL.md begins with same four core fields in order, optional invocation fields after.
- **Acceptance criteria**:
  - Repo consistency tests assert four core fields first in order.
  - update-changelog remains compliant without new edits.
  - setup-update-changelog keeps disable-model-invocation after core fields.
  - yt-transcript gains license and compatibility.
  - communication-style drops author and gains license and compatibility.
  - compatibility: opencode stays non-blocking hint.

## Issue #65: Harden setup verification for release helper scripts

- **Issue URL**: https://gitea.derewonko.com/audioscavenger/skills/-/issues/65
- **Parent**: #61
- **What to build**: Setup verification fails loudly when installed release helper script missing and sync-version guarded/removed for repos without plugin manifest.
- **Acceptance criteria**:
  - Setup verification includes explicit existence checks for every installed helper script.
  - Missing helper causes setup verification to fail.
  - Helper scripts remain in both repo working and setup asset locations.
  - sync-version guarded or removed when no plugin manifest exists.
  - Repo consistency tests assert updated verification text.

## Issue #66: Add GLOSSARY entries for release vocabulary

- **Issue URL**: https://gitea.derewonko.com/audioscavenger/skills/-/issues/66
- **Parent**: #61
- **What to build**: GLOSSARY defines Release name, Release headline, and Release notes without YouTube references.
- **Acceptance criteria**:
  - GLOSSARY contains Release name, headline, notes.
  - None of the three entries references YouTube.
  - Only those three release terms added.

## Issue #67: Correct five published Gitea releases in place

- **Issue URL**: https://gitea.derewonko.com/audioscavenger/skills/-/issues/67
- **Parent**: #61
- **What to build**: Five listed Gitea releases show v-prefixed names and bodies opening with their release headline, bullets preserved, no changelog entry.
- **Acceptance criteria**:
  - Gitea MCP reads show v1.5.33, v1.5.34, v1.6.0, v1.6.1, v1.6.4 as release names.
  - Each corrected body opens with its release headline.
  - Existing bullets preserved.
  - No changelog entry created for corrections.
  - Gitea MCP reads verify all five releases.
