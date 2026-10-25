# Issue tracker: GitHub

**Created:** 2026-10-20

This repo's issues are hosted on GitHub. Use the `gh` CLI for all operations. (The skill for this is not in the repo.)

## Conventions

- **Create an issue:** `gh issue create --title "..." --body "..."`. Use `--body-file -` to read a multi-line body from stdin (heredoc). Create a label first if it is missing: `gh label create "..." --color "..." --description "..."`. A label must exist in the repo before it can be applied to an issue (`gh issue create --label` / `gh issue edit --add-label` error on unknown labels).
- **Read an issue:** `gh issue view <number> --comments`. Machine-readable: `gh issue view <number> --json number,title,state,author,labels,body,comments`.
- **List issues:** `gh issue list --state open --label "..."` with `--json` field selection and `--search` as needed, plus `--author`, `--assignee`.
- **Comment on an issue:** `gh issue comment <number> --body "..."`.
- **Apply / remove labels:** `gh issue edit <number> --add-label "..."` / `--remove-label "..."`. Comma-separated lists or repeat the flag.
- **Close:** `gh issue close <number> --comment "..."` (gh accepts a closing comment directly). Use `--comment "Reason: completed"` (or `not planned` / `wontfix`) so the close reason is recorded; a ticket closed without one shows only "closed" with no completed/not-planned distinction.

Infer the repo from `git remote -v`; `gh` resolves the repo from the remote (or `gh repo set-default`).

## When a skill says "publish to the issue tracker"

Create a GitHub issue: `gh issue create --title "..." --body "..."`.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.

## When a skill renders a Questionnaire

You are strictly forbidden from outputting conversational markdown lists (e.g., "1. Option A, 2. Option B") whenever executing any `mattpocock/skills` pipeline phase:

1. Grill Sessions (Stress-testing ideas/code alignment)
2. To-Spec (Mapping out implementation boundaries)
3. To-Ticket (Triage and breakdown for execution loops)

Always structure decisions using machine-readable options so the OpenChamber GUI handles them via interactive visual radio components.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map:** a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body. `gh issue create --label wayfinder:map`.
- **Child ticket:** an issue linked to the map with `Part of #<map>` at the top of its body and labels `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking:** GitHub supports native issue dependencies and sub-issues, but `gh` exposes them only partially; for parity with the Gitea flow use a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Frontier query:** list the map's open children (`gh issue list --state open`, scoped by the `Part of #<map>` lines or the `wayfinder:*` labels), drop any with an open blocker (an open issue in the `Blocked by` line) or an assignee; first in map order wins.
- **Claim:** `gh issue edit <number> --add-assignee <username>`, the session's first write. `gh` accepts `@me` as a shorthand for the logged-in user.
- **Resolve:** `gh issue comment <number> --body "..."`, then `gh issue close <number>`, then append a context pointer (gist + link) to the map's Decisions-so-far.
