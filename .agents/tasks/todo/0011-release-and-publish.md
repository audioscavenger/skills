# Release and publish mechanism

Status: not started. Decision task: grill the user on the mechanism before
writing any workflow.

## Context

Versioning is manual today: `package.json` holds the version, `npm run
sync-version` copies it into `.claude-plugin/plugin.json`, and `npm test`
asserts the pair. `.agents/repo-rules.md` says releases are manual by choice.
There is no tag, no publish step, and no public surface yet.

## Goal

One simple, understood scheme:

- **Release** means commit and push a version tag that starts with `v`
  (`v1.6.0`). Releasing triggers publication to public surfaces (e.g.
  skills.sh).
- **An ordinary commit** bumps the project version in the plain `1.5.9`
  format only, and never triggers publication.

## Tasks

- [ ] Grill the user to settle which commit bumps which part of the version
  (`1.5.9`) and what a release tag (`v1.6.0`) implies for `package.json` /
  `plugin.json`.
- [ ] Decide the publish targets and the trigger (CI on tag push, a local
  script, or Gitea Actions) and draft the mechanism.
- [ ] Update `.agents/repo-rules.md` (Versions section) to state the rule.
- [ ] Update `README.md` installation/update wording once publication is real.

## Notes

- Related: 0004 (restore marketplace install), 0005 (submit to skills.sh).
- Bump `package.json` by hand and run `npm run sync-version`; `npm test`
  checks the pair.
