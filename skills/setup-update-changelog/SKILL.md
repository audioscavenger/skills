---
name: setup-update-changelog
# prettier-ignore
description: 'Install the changelog package into another repository: copies scripts, templates, and agent guide lines, detects package manager / pre-commit / CI, and verifies with changelog:check.'
license: MIT
compatibility: opencode
disable-model-invocation: true
---

# setup-update-changelog

Install the changelog package into another repository. Run this once per
target repository, after the plugin is already installed there.

## Gate

Proceed only when the current message explicitly asks to set up the changelog
package in this repository. Read this SKILL.md first; the procedure below is
the whole skill.

## Prerequisites

The target repository must already have this plugin installed so that `skills/communication-style/` is available. This skill bundles `update-changelog` under `assets/skills/`.

## Procedure

Run through every step below in order. A later step assumes every earlier step succeeded.

### 1. Create the skill directory in the target

Use `.agents/skills/` by default. If the target already keeps skills elsewhere
(`.claude/skills/`, `.codex/skills/`, `.opencode/skills/`, `~/.agents/skills/`,
`~/.claude/skills/`), use that location instead.

Copy `assets/skills/update-changelog/` and `skills/communication-style/` into the target's skill directory (for example `.agents/skills/`). Register them in the target's plugin or skill manifest and add links in its README.

### 2. Copy the scripts

Copy these files into the target's `scripts/` directory:

- `assets/scripts/changelog/build.mjs`
- `assets/scripts/changelog/lib.mjs`
- `assets/scripts/changelog/release-notes.mjs`
- `assets/scripts/changelog/lib.test.mjs`
- `assets/scripts/bump-version.mjs`
- `assets/scripts/dev.mjs`

Copy `assets/scripts/sync-plugin-version.mjs` only when the target has a plugin manifest (`.claude-plugin/plugin.json`). Without a plugin manifest, do not copy that script and do not add `sync-version` or `check-version` in step 3; a sync script cannot work without the manifest it writes.

Adapt `RELEASE_PACKAGE_FILES` in `bump-version.mjs` to the target's manifests. The shipped `bump-version.mjs` contains `RELEASE_PACKAGE_FILES = ["package.json"]` and the agent must edit that constant to the target's manifests. Detect the target's package manager from its lockfile:

- `package-lock.json` → npm
- `pnpm-lock.yaml` → pnpm
- `yarn.lock` → yarn
- `bun.lockb` → bun

Adapt any lockfile step to the detected package manager. If no lockfile is present, ask which package manager to use.

### 3. Add npm scripts

Add these scripts to the target's `package.json`:

```json
"changelog:build": "node scripts/changelog/build.mjs",
"changelog:check": "node scripts/changelog/build.mjs --check",
"changelog:write": "node scripts/dev.mjs write-changelog",
"dev": "node scripts/dev.mjs",
"release": "node scripts/dev.mjs create-release"
```

Keep `sync-version` and `check-version` if the target uses a plugin manifest (copy `assets/scripts/sync-plugin-version.mjs` as in step 2 and add:

```json
"sync-version": "node scripts/sync-plugin-version.mjs",
"check-version": "node scripts/sync-plugin-version.mjs --check",
```

Do not remove or rename existing scripts. If a script with the same name already exists, report the conflict rather than silently overwriting it.

### 4. Create the changelog directory

Create `changelog/` with:

- `README.md` - copy from this repository's `changelog/README.md` and adjust names to the target
- `unreleased.md` with only:

```markdown
---
title:
---

## App
```

- One `<version>.md` per existing release, discovered from git tags matching
  `v*.*.*` or `*.*.*`, then from an existing `CHANGELOG.md`, then from an
  existing `changelog/` directory. Each file must carry front-matter with
  `version`, `date`, and `title`, and a `## App` section. When the source
  content is sufficient, populate the bullets (New, Improvements, Fixes,
  Misc); otherwise leave a minimal valid entry and report it for manual review.

Run `npm run changelog:build` to generate `changelog/index.json` (and refresh
`CHANGELOG.md` if retained).

### 5. Wire hooks and CI

**Pre-commit:** detect the target's framework:

- `husky` in `package.json` or a `.husky/` directory → add `npm run changelog:check` to `.husky/pre-commit`
- `lint-staged` config (`.lintstagedrc`, `.lintstagedrc.json`, `.lintstagedrc.yml`, `.lintstagedrc.mjs`, `.lintstagedrc.cjs`, or the `lint-staged` key in `package.json`) → add `changelog:check` to the staged scripts
- `simple-git-hooks` → add to its pre-commit entry
- `lefthook.yml` or `.lefthook.yml` → add `changelog:check` as a pre-commit step
- Nothing detected → document the manual hook requirement; do not invent one

**Pre-push (release gate):** if `husky` is detected, copy `assets/husky/pre-push` to the target's `.husky/pre-push` and `chmod +x` it. This aborts a `v*` tag push unless `changelog/<version>.md` exists with a title and at least one bullet and `package.json` matches the tag. If no hook framework is detected, document the manual pre-push requirement; do not invent one.

**Release workflow:** detect CI from existing files:

- `.github/workflows/` → GitHub Actions
- `.gitea/workflows/` → Gitea Actions
- `.gitlab-ci.yml` or a `.gitlab/` directory → GitLab CI

If a workflow file exists, add a step that runs `npm run changelog:check` and
verifies the release notes file for the tagged version is non-empty.
Do not create a workflow from scratch.

### 6. Update agent guidance

Add these lines to the target's agent guide:

- `changelog/` is read-only: a fix, feature, or merged PR lands without a changelog line. Release notes are written only when the maintainer asks, through the `update-changelog` skill.
- Load the `communication-style` skill once, at the start of the session, before your first reply.

Detect the guide file in this order:

- `AGENTS.md` in repo root
- `CLAUDE.md` in repo root
- `.github/AGENTS.md`
- If none exists, ask whether to create one

### 7. Verify

Before running any check, confirm every installed helper script exists at its target path. The installed helpers are:

- `scripts/changelog/build.mjs`
- `scripts/changelog/lib.mjs`
- `scripts/changelog/release-notes.mjs`
- `scripts/changelog/lib.test.mjs`
- `scripts/bump-version.mjs`
- `scripts/dev.mjs`

When the target uses a plugin manifest, `scripts/sync-plugin-version.mjs` is also an installed helper and must exist. When it does not, that script must be absent and the `sync-version` and `check-version` entries must be absent from `package.json`.

When the target has no plugin manifest, a copied sync script or a `sync-version` or `check-version` entry is a failed setup. Report the offending path or script name and stop.

A missing installed helper script is a failed setup. Report the missing path and stop; do not run `changelog:check` against an incomplete install.

When every installed helper exists, run `npm run changelog:check`. If the target has a `check` script, also offer to run it. Report:

- which files were copied, created, or adapted
- the existence check for each installed helper script, passed or failed
- whether `sync-version` was kept (plugin manifest present) or left out (no plugin manifest)
- what remains manual (hook framework, CI wiring, release entries needing human content)
- the verification result

Do not commit, tag, or push for the target; leave those to its maintainer.

## Done when

- Every installed helper script exists at its target path, and setup fails if one is missing
- `scripts/sync-plugin-version.mjs` and the `sync-version` and `check-version` scripts are present only when the target has a plugin manifest
- `changelog:build` writes `changelog/index.json` without errors
- `changelog:check` passes
- Agent guide lines were added to the detected guide file
- A short report lists remaining manual items, if any
