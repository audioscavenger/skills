---
title: Releases get their story straight
---

## App

### New

- Agent rules: parallel agents work on separate files; edits to a shared file run in sequence.
- Glossary: Release name, Release headline, and Release notes have entries.
- Release evidence: a check compares published Releases with recorded names, headlines, and bullets to catch drift.

### Improvements

- **Release flow:** `bump X and ship`, `push and release`, and `push and ship` prepare the version locally, then ask before the tag is pushed.
- Release contract: a confirmed `v*` tag push is the only thing that creates a public Gitea Release; `main` stays untouched.
- Versions: the next number comes from the last tag and the commits since it, so ordinary commits leave the installed version alone.
- Setup verification: installing the changelog package checks every helper script and skips version sync when the target has no plugin file.
- Skill headers: `name`, `description`, `license`, and `compatibility` keep one order, and agents cannot run `update-changelog` on their own.

### Fixes

- **Published Releases:** five older Gitea Releases showed descriptive names and notes without the headline; they were corrected in place with bullets kept.
- Release notes: published Releases now use `v` plus version as the name, open with the headline, and take their body from the new changelog files.
