# Agent Setup

Machine and environment setup for agents working in this repository.

## Environment

- OS: Windows 10. OpenCode runs inside MINGW64 Git Bash (bash.exe), NOT cmd.exe or PowerShell.
- Shell: Git Bash only. MSYS2 POSIX syntax, **forward slashes for all paths** (`C:/example/path/...`) never use backslashes in paths, or unix paths like `/e/example/Gitea/...`.
- Temp: `%TEMP%` on Windows, or your OS temp directory.
- Node: nvm-windows installed. Run `nvm default` to check version (active: 26.13.0).
- Git: `core.autocrlf=true` with `* text=auto`. "LF will be replaced by CRLF" warning is normal.

## Encoding & line endings

- All files: UTF-8 without BOM. No em/en dash; use hyphen or colon. No ellipsis; use `...`.
- CRLF required for `*.bat`, `*.cmd`, `*.ini` (LF-only breaks execution). Everything else: LF only.

## Shell execution rules (Windows - Git Bash)

1. **Quote paths with spaces** - `"C:/Program Files/example/foo"`.
2. **Prefer repo relative paths** - `src/file.js` over `E:/Gitea/example/project/src/file.js`.
3. **Prefer built-in tools** (Read/Write/Glob/Grep) over Bash for file ops.

## File edits

- Under 200 lines: REWRITE with `write`. Don't use `edit`: full rewrite avoids exact-match and escapes failures.
- Over 200 lines: `edit` for surgical changes. If `edit` fails once, switch to `write` tool.

## Tool preferences

- `rg` over `grep`, `fd` over `find`, `eza` over `ls/tree`, `yq` for YAML/TOML/XML. `sd` is preferred for literal string replacement; `sed` is guarded by sed-guard.sh.
- Text replacement: `sd` default for literal strings (paths, URLs, code snippets, quotes, backticks, special chars). `sed` only for structural changes.

## Behavior

- When done, stop. Concise responses; no excessive explanation unless asked.
- Comments: always add comments for new code, modules, functions. Reword/move existing comments with code, never delete without asking first.
- Tool use: never invent tool names. On failure, read error and change approach; never repeat same call.
- Anti-death-loop: repeated failed permutations forbidden. Verify exact tool path from catalog before retry.

## Subagent task rules

- A subagent must receive exactly ONE task at a time. Never bundle multiple steps, research phases, file writes, and posting actions into a single subagent prompt.
- Itemized tasks from a single ticket executed "in order" (e.g., "Do this: 1. ... 2. ... 3. ...") are forbidden. If a ticket has ordered steps, split them into separate subagent calls, one per call, with the parent agent sequencing.
- A bad example (forbidden): giving one subagent a 5-step sequence like "1. Read ... 2. Search ... 3. Write ... 4. Draft ... 5. Post ..." from one ticket.
- The parent agent handles sequencing; the subagent handles exactly one discrete deliverable.
- Per-call, not per-session: the parent may spawn many subagent calls (e.g. wayfinder research tickets, implement-spec implementers / merger, code-review Standards and Spec axes in parallel). Each call must carry exactly one discrete brief; never hand a single subagent an itemized sequence like "1. Read ... 2. Search ... 3. Write ...".
- Subagents may finish with no report and may skip required steps (e.g. committing). The parent must verify with `git status` / `git log`, run the tests, and commit any missing work before merging or closing a ticket.

## Gitea MCP - critical tools

Call: tools["gitea"].<name>({...}). Read the tool's schema for its valid `method` values before calling, and never guess one.

Read/write pairs: `<noun>_read` / `<noun>_write` for branch, commit, issue, label, milestone, package, project, release, repo, tag, timetracking, wiki, plus actions_config_read/_write, actions_run_read/_write, pull_request_read / pull_request_write. Not `issues_*`, not `pulls_*`, not `repos_*`, not `labels_*`.

`issue_write` methods: create | update | add_comment | update_comment | delete_comment | add_labels | remove_label | replace_labels | clear_labels | add_dependency | remove_dependency | add_attachment | delete_attachment.
`issue_read` methods: get | get_comments | get_comment | get_labels | get_blocked_by | get_blocking | get_assignee_candidates | get_attachments | get_attachment | download_attachment.

Dependencies: owner, repo, issue_number, dependency_type ("blocked_by" | "blocking"), related_issue_number.

No native sub-issues. A child body opens with `## Parent` + `<title> (#N)`; the parent keeps `## Sub-issues` with `- [ ] #N title`. `add_dependency` is blocking only, never parenting.

# Your Model

- Name: OpenGo
- Provider ID: omniroute
- Model ID: OpenGo
