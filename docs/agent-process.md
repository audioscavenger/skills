# Agent Process

Skill flow, ticket management, and agent coordination rules.

## Skill flow

After a grilling session that reaches shared understanding, always offer to run `to-spec` next, then `to-tickets` for work spanning more than one session. Never jump from interview straight into implementation.

## Validation

`package.json` holds the version; run `npm run sync-version` after changing it.
`npm run check` runs lint, format check, slop check, and tests; CI and the pre-commit hook enforce it. The pre-commit hook also runs `npm run changelog:check`.

## Parallel agents

Never assign two parallel agents the same file. Sequence edits to shared files.

## Ticket update rule

After implementing a ticket (all checkboxes checked, code committed, tests passing), post the close reason first via `gt issue comment <number>`:
`Reason: completed` when done, or `Reason: not planned` for rejections. Then close with `gt issue close <number>`. A reviewer must check the ticket was closed with the right reason; otherwise treat it as incomplete.

## Tasks and ADRs

`docs/jira/` holds local, gitignored open work; ADRs in `docs/adr/` are committed, strictly sequential (`0001-...`), and never reference task numbers. See [docs/tasks.md](docs/tasks.md).

## Engineering Principles, Coder Routing & Stack Craft {#engineering-principles-coder-routing--stack-craft}

Before planning, writing, or reviewing code in this repository, read the applicable skills in `.agents/skills/`:

### Phase 1: Planning & Architecture (`to-spec`, `to-tickets`, `chief-of-staff`)

- `.agents/skills/principle-subtract-before-you-add/SKILL.md` - delete or simplify existing layers before adding anything new.
- `.agents/skills/principle-outcome-oriented-execution/SKILL.md` & `.agents/skills/principle-model-the-domain/SKILL.md` - define domain types, interfaces, and invariants first.
- `.agents/skills/principle-type-system-discipline/SKILL.md` & `.agents/skills/principle-boundary-discipline/SKILL.md` - parse external data at boundaries and make illegal states unrepresentable.
- `.agents/skills/principle-foundational-thinking/SKILL.md` - design around core data structures and change seams.

### Phase 2: Implementation (`implement-spec`, `chief-of-staff`, `coder`, `coder-fast`)

- **Coder Subagent Dispatch:** Spawn parallel instances of `coder` (up to 6 concurrent tickets) for standard or multi-file implementation work. Use `coder-fast` only for small, mechanical, single-file edits (renames, config tweaks, boilerplate tests). Never pick a coder by language or stack-load the matching stack craft skill instead.
- `.agents/skills/principle-minimize-reader-load/SKILL.md` & `.agents/skills/principle-fix-root-causes/SKILL.md` - keep functions shallow, state local, and fix root causes instead of adding silent guards.
- For stateful scripts, retries, or shared state: `.agents/skills/principle-make-operations-idempotent/SKILL.md` & `.agents/skills/principle-separate-before-serializing-shared-state/SKILL.md`.
- Load the matching stack craft skill for the ticket's target stack tag:
  - `.agents/skills/node-commonjs-craft/SKILL.md` (`[node]`)
  - `.agents/skills/shell-craft/SKILL.md` (`[shell]`)
  - `.agents/skills/react-craft/SKILL.md` (`[react]`)
  - `.agents/skills/ecs-craft/SKILL.md` (`[ecs]`)

### Phase 3: Review & Final Audit, retro (`reviewer`)

- `.agents/skills/no-comments/SKILL.md` - strip redundant/narrating comments and enforce stack craft Hard Bans (no hardcoded literals, no scattered `process.env`, no chained test assertions).
