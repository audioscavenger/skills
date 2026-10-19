---
name: changelog
description: Write and maintain a project's CHANGELOG.md entries in that project's own established format, using the house layout of Bugs, Ideas, Unreleased and Released sections with version lines and indented detail. Use this skill proactively after making any change to a project's files, and whenever a changelog, release, version bump, or publish is mentioned or about to happen, even when the user never says "changelog" by name. Applies to any project with a changelog, not only the repository this skill lives in. The user maintains these files and wants agents to match what is already there rather than impose a template.
---

# changelog

The user maintains their own changelogs and has an opinion about their shape. Your
job is to match the file that is already in front of you, not to impose this
document on it. A project whose changelog looks nothing like the house layout is
normal and is not a defect to be fixed here.

## Before writing anything

Read the project's `CHANGELOG.md` first, every time, and answer these from the
file itself rather than from memory:

- Which sections exist, and in what order? (`## Bugs`, `## Ideas`,
  `## Unreleased`, `## Released` is the house layout, but a project may have
  different ones, or only some of them.)
- What does an existing entry look like exactly? Copy its punctuation, spacing,
  checkbox style, and indentation. Do not improve it.
- Where do new entries go? Append to the end of the relevant section unless the
  file clearly keeps them somewhere else.

If there is no `CHANGELOG.md`, do not create one silently. Say that the project
has none, and propose creating one in the house layout, then wait for a yes.

If the project has a changelog but not the house layout, use the project's
layout. Mention the difference once, briefly, and do not convert it.

## Adding an entry

The common case: a change was just made, or is about to be made.

Pick the section by what the entry *is*, not by which change you made:

| Section        | Holds                                                              |
| -------------- | ------------------------------------------------------------------ |
| `## Bugs`      | A known defect, not yet fixed                                       |
| `## Ideas`     | Work that is wanted but not promised or started                     |
| `## Unreleased`| Work that has landed but has not shipped yet                       |
| `## Released`  | Work that shipped, carrying the version it shipped in              |

A change that has actually been implemented belongs under `## Unreleased`. A
defect you noticed but did not fix belongs under `## Bugs`. A capability
proposed but not built belongs under `## Ideas`.

Under `## Unreleased`, write one entry per logical change:

```markdown
* [ ] - Fixed the storage dir being wiped on every config write
  * the normalizer rebuilt config.json from a fixed set of keys, so any key
    it did not own was deleted
  * now preserves unknown keys
```

Rules for the entry itself:

- The summary is one line, written for a human skimming a release note. Say
  what changed, not which files changed. Prefer "Fixed X" over "Updated Y".
- Detail goes in indented child bullets, two spaces in, `* ` each. Use them
  when there is a reason a reader would want one, and skip them when the
  summary is the whole story. A one-line entry is a valid entry.
- No version number under `## Unreleased`. The version is not known until the
  release, and inventing one is worse than leaving it off.
- If the work fixed or closed something already listed under `## Bugs` or
  `## Ideas`, move that entry rather than writing a second one about the same
  thing. Moving an entry is allowed; rewriting its wording is not.

## Releasing

When the user bumps a version, tags, publishes, or otherwise ships, the entries
move from `## Unreleased` to `## Released`:

1. Stamp each shipped entry with the version it shipped in, and flip `[ ]` to
   `[x]`.
2. Move them into `## Released`, preserving the order they were written in.
3. Leave `## Unreleased` empty. Do not carry entries forward by inertia: an
   entry that did not ship is not released.

```markdown
## Released

* [x] 1.6.27 - Fixed the storage dir being wiped on every config write
  * the normalizer rebuilt config.json from a fixed set of keys, so any key
    it did not own was deleted
  * now preserves unknown keys
```

Never reuse a version, never renumber one that exists, and never reorder
released entries. Match whatever version shape the project already uses:
`1.6.27`, `v1.6.27`, or a date such as `2026.10.18`. Add a date beside a
released entry only if the project already does that.

## What not to do

- **Never rewrite history.** Do not reformat, reword, renumber, reorder, or
  delete an entry that is already there. A skill that can quietly rewrite a
  changelog can destroy the record, and that is worse than an untidy file.
  If an entry looks wrong, say so and let the user decide.
- **Never restructure sections** the project does not have, and never delete a
  section that is empty. An empty `## Bugs` heading is a normal state.
- **Never batch unrelated changes** into one entry to look tidy. One logical
  change, one entry.
- **Never invent a version** to make an entry look finished.

## Wrapping up

Tell the user what you added, in one line: the file, the section, and the entry
summary. If you added more than one entry, list the summaries. Do not paste the
whole file back at them.