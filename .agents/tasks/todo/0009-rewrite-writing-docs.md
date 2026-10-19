# Rewrite `.agents/writing-docs.md` to be an agent-facing doc-writing guide

Status: not started.

## Context

`.agents/writing-docs.md` is 96 lines. It documents this repo's own docs-page
conventions (the published `skills-<name>` URL, the page template, the
published-page "Common questions" hunt) and points at Matt's AI Coding
Dictionary, now published at a URL the user has fixed. Most of it describes a
publishing system the user is moving away from, and it references buckets
(`engineering/`, `productivity/`) and skills (`to-spec`, `ask-matt`,
`grill-with-docs`, `setup-skills`) that are not in this repo.

## Goal

Rewrite the file from scratch so it is only what an agent needs to write good
**documentation** anywhere: the skill(s) to call, and the principles to apply.
It must stop describing this repository's internal layout and publishing
mechanism.

## Tasks

- [ ] Rewrite the file entirely, ultra-simplified.
- [ ] Keep only references to skills an agent would use to write docs better
  (e.g. a docs-writing skill), not skills that belong in this repository.
- [ ] Point at the AI Coding Dictionary at the URL the user fixed, as a
  vocabulary/lingo to be used by users and agents.
- [ ] Drop anything describing this repo's own docs pages, published URLs, or
  buckets (that decision belongs to task 0008).

## Notes

- Related: 0008 (what `docs/` is for).
