# Writing docs pages (agent-facing)

This file tells an agent which skills to call to write better documentation.
It does not describe this repo's internal docs tree; that lives in
`.agents/repo-rules.md` under the "Docs pages" section.

## Skills to call

- `grill-with-docs` — when you need to challenge a draft's clarity or ask
  hard questions before a doc goes out.
- `domain-modeling` — when a concept needs sharpening (new vocabulary,
  ambiguous term, missing definition in `GLOSSARY.md`).
- `changelog` — when the doc describes a released change; use this to
  format the entry in the project's `CHANGELOG.md` rather than inventing
  a template.

## Vocabulary (the dictionary)

When writing docs, use the vocabulary from the AI Coding Dictionary, which is
published by Matt Pocock at
`github.com/mattpocock/dictionary-of-ai-coding`. It is a lingo meant for
humans and agents alike: the terms there (context window, subagent, harness,
primary source, agent mode) are the house vocabulary for AI coding, so prefer
the dictionary's word over a synonym you invent. Link the first use of each
term to the dictionary entry; leave later uses unlinked.

## Principles (short)

- Explain the why, not the process. A doc orients; it never reproduces
  `SKILL.md` steps.
- Never name the author. State the substance as a plain claim.
- Use the skill's leading words (seam, deep module, tracer bullet) so the
  page and the skill speak one language.
- Surface the skill's defining idea in a table or a list, never a paragraph.
- Keep links absolute; never make them repo-relative (they break once
  published).

## Done when

- The page exists at `docs/<bucket>/<name>.md` only when the skill needs it.
- The page is worded for the reader, not for an agent routing to it.
- The first occurrence of each AI Coding Dictionary term is linked to its
  entry; later occurrences are unlinked.
- No em dashes in prose; use commas, colons, periods, or parentheses.
- The `CHANGELOG.md` has an entry (use the `changelog` skill) describing
  the doc change.