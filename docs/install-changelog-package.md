# Install the changelog package in another repository

Use this document only when installing the changelog package into another
repository. It is a one-time migration guide, not part of normal development.

This guide installs the changelog mechanism from this repository into another repository.

## Recommended path: use the `setup-update-changelog` skill

Run `/setup-update-changelog` in the target repository. The skill carries all
template files (scripts, changelog templates, agent guide lines), detects the
target's package manager, pre-commit framework, and CI system, wires hooks and
CI, updates the agent guide, and verifies the installation with `npm run changelog:check`.

Read `skills/setup-update-changelog/SKILL.md` for the full procedure.

## Manual fallback

Use this document only if the skill is unavailable.

## 1. Copy skills

Copy `skills/setup-update-changelog/assets/skills/update-changelog/` and `skills/communication-style/` into the target's skill directory (for example `.agents/skills/`). Register them in the target's plugin or skill manifest and add links in its README.

## 2. Copy scripts

Copy these files into the target's `scripts/` directory:

- `scripts/changelog/build.mjs`
- `scripts/changelog/lib.mjs`
- `scripts/changelog/release-notes.mjs`
- `scripts/bump-version.mjs`
- `scripts/dev.mjs`

Adapt `RELEASE_PACKAGE_FILES` in `bump-version.mjs` to the target's manifests. Adapt any lockfile step to the target's package manager.

## 3. Add npm scripts

Add these scripts to the target's `package.json`:

```json
"changelog:build": "node scripts/changelog/build.mjs",
"changelog:check": "node scripts/changelog/build.mjs --check",
"dev": "node scripts/dev.mjs",
"release": "node scripts/dev.mjs create-release"
```

Keep `sync-version` and `check-version` if the target uses a plugin manifest. Without a plugin manifest, do not copy `assets/scripts/sync-plugin-version.mjs` and do not add those npm scripts. A copied sync script or sync npm script is a failed setup; report the offending path or script name and stop.

## 4. Create the changelog directory

Create `changelog/` with:

- `README.md` (copy from this repository and adjust names)
- `unreleased.md` with only:

```markdown
---
title:
---

## App
```

- One `<version>.md` per existing release, using the front matter and `## App` shape documented in `changelog/README.md`.

Run `npm run changelog:build` to generate `changelog/index.json` (and refresh `CHANGELOG.md` if retained).

## 5. Wire hooks and CI

- Pre-commit: run `npm run changelog:check`.
- Release workflow: run `npm run changelog:check` and verify release notes are non-empty for the tagged version.

## 6. Update agent guidance

Add these lines to the target's agent guide:

- `changelog/` is read-only: a fix, feature, or merged PR lands without a changelog line. Release notes are written only when the maintainer asks, through the `update-changelog` skill.
- Load the `communication-style` skill once, at the start of the session, before your first reply.
