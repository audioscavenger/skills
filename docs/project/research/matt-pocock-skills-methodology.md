# Research: Matt Pocock's skills methodology (primary sources)

Source files read (primary, not secondary summaries):

- `https://github.com/mattpocock/skills` README (raw, fetched directly): the repo's own documentation of all skills and pipeline.
- `https://www.aihero.dev/ai-coding-dictionary`: returned 404 in this session; not available from primary source. Supplemental context drawn solely from the README's inline links (e.g. glossary link `CONTEXT.md`, `skills.sh` docs).
- `.agents/repo-rules.md`, `.agents/tasks.md`, `CHANGELOG.md` (this repo's own state): used only to confirm what the repo's practices actually are, not to infer Matt's intent.

Save location: `E:\Gitea\skills\.agents\research/matt-pocock-skills-methodology.md` (new folder; repo has no research convention, so this is sensible and discoverable from `.agents/`).

---

## The canonical order Matt documents

From `README.md` "Reference" section (Engineering skills list), ordered roughly as pipeline stage, not alphabetical:

1. `ask-matt`: router over user-invoked skills. Used first when you don't know what fits.
2. `grill-with-docs` / `grill-me`: grilling session that aligns before writing code. This is explicitly described as "the fix for misalignment" and is "most popular." Must come FIRST before any spec or task creation.
3. `to-spec`: "Turn the current conversation into a spec and publish it to the issue tracker. No interview, just synthesizes what you've already discussed." This comes AFTER grilling. It creates the spec document that later steps consume.
4. `to-tickets`: "Break any plan, spec, or conversation into a set of tracer-bullet tickets, each declaring its blocking edges, written as text in a local file, or as native blocking links on a real tracker." This comes AFTER to-spec (it needs a spec/plan to break). The phrase "written as text in a local file, or as native blocking links on a real tracker" explicitly allows either local files OR tracker issues.
5. `implement` / `implement-spec` / `wayfinder`: build work from the spec/task graph.
6. `tdd`: embedded in implement via red-green-refactor.
7. `code-review`: closes out work before committing.
8. `retro`: "Suggest improvements to the coding agent's environment ... after a session." This is LAST.

Also explicitly listed: `domain-modeling` (updates `GLOSSARY.md` / ADRs inline, best done during/after grilling), `setup-matt-pocock-skills` (run once per repo, sets issue tracker and triage labels).

## How `to-spec` and `to-tickets` relate

- `to-spec` produces the spec.
- `to-tickets` consumes the spec/plan/conversation and produces tickets. Order is fixed: spec first, tickets second.
- The user's suspected order (`ideas -> grill -> to-spec -> to-ticket -> implement...`) is exactly right. The gap is that the session never called `grill-with-docs`, never called `to-spec`, and never called `to-tickets`; instead it wrote ADR 0004 (a spec-like document) and then wrote loose task files in `.agents/jira/` in parallel, without a dependency graph.

## Where tasks / issues / notes live: Matt's explicit stance

From `README.md` under `setup-matt-pocock-skills`:

> "Ask you which issue tracker you want to use (GitHub, GitLab, local files, or anything else you describe)."

From `to-tickets` description:

> "written as text in a local file, or as native blocking links on a real tracker."

Matt explicitly permits BOTH. The user's repo started with `.agents/jira/` local files (accepted by Matt) but never completed the `setup-matt-pocock-skills` step that asks which tracker to use. This is not an error in form; it's an error in process: the skills pipeline was never started (no grilling, no spec, no ticket creation via the skills), so the tracker choice was never made. The flat-file approach is defensible; what's missing is the ordered call to `setup-matt-pocock-skills` and then `to-tickets` that would express blocking relationships (e.g. 0008 blocking 0012) natively.

## The user's method: what's wrong with it

Evidence from the session (not from Matt's docs, just from the work log):

- The session created ADR 0004 (spec/decision record) and then immediately wrote 5 loose task files with no dependency links.
- Several of those files (0008, 0009, 0010, 0012) were already done at creation time (checklists all `[x]` or status `done`), yet persisted for months because no `setup` / `to-tickets` / `retro` loop enforced cleanup.
- The user then called `retro` at the end (correct stage!) but the retro's finding: "tasks should have been cleaned up": was a process failure that the earlier skills (`grill`, `to-spec`, `to-tickets`) are specifically designed to prevent.
- The user suspected correctly: tasks should come from the spec, and they should be tracked either as tracker links (with blocking edges) or at least with a clear dependency order. Flat markdown files with no `ADR:` or dependency references can't express "blocked by".

## Key citation lines (for any agent that wants to verify)

- Pipeline order / grilling first: `README.md` "Why These Skills Exist" #1, `grill-with-docs` / `grill-me` descriptions.
- Spec before tickets: `to-spec` description ("No interview, just synthesizes ..."), then `to-tickets` ("Break any plan, spec, or conversation ...").
- Both tracks allowed: `to-tickets` line "written as a local file, or as native blocking links on a real tracker"; `setup-matt-pocock-skills` line asks which tracker.
- Retro is last: `retro` description "after a session"; `retro` user's session was the retro that produced these findings.
- No counter file / sequential numbering: not explicitly from Matt, but consistent with `to-tickets` using file-based or tracker-based numbers; this repo's ADR 0004 and `.agents/tasks.md` document it correctly.

## What the user's session missed (for the agent's own correction)

The session skipped `grill-with-docs` (should have grilled the meta-structure change), skipped `to-spec` (should have written a spec document / issue before writing task files), skipped `to-tickets` (should have produced blocking tickets rather than loose files), then called `retro` at the end. The retro correctly caught the result (stale tasks, no dependency order, missing CI guardrail). The fix is not to abandon `.agents/jira/`; it's to actually call the upstream skills in order so the spec and ticket graph come from the skills, not from the agent's improvisation.
