# FLOW: Development Step-by-Step

> From `ask-matt`: idea → ship flow for any repo
> Keep this visible: `E:/TEMP/WIN10-PRONWKST/eric/opencode/`

## Main Flow (idea → ship)

1. **`/grill-with-docs`**: sharpen idea, leave paper trail (`GLOSSARY.md`, ADRs)
2. **Branch: can you settle in conversation?**
   - No runnable answer needed → continue to step 3
   - Needs prototype → **`/handoff`** out → open new session → **`/prototype`** (throwaway code) → **`/handoff`** back → reference from original
3. **Branch: multi-session build?**
   - Yes → **`/to-spec`** (spec) → **`/to-tickets`** (tracer-bullet tickets with blocking edges) → `/implement` per ticket (clear context between) OR `/implement-spec` (parallel subagents) → `/clear` between → `/retro`
   - No → **`/implement`** right here → `/tdd` (red-green-refactor) → `/code-review` (Standards + Spec) → `/retro`
4. **`/retro`**: close loop: environment changes (navigation, checks, coding standards), not code

## On-Ramps

- Bugs piling up → `/triage` → `/implement`
- Broken → `/diagnosing-bugs` (tight feedback loop) → `/retro` → maybe `/improve-codebase-architecture`
- Foggy/huge effort → `/wayfinder` (decision map → `/to-spec` → `/to-tickets`): **never** skip `/to-spec`

## Design & Decisions (underneath)

- Design module → `/codebase-design` (deep module vocabulary: Interface/Depth/Seam/Adapter/Leverage/Locality)
- Sharpen domain → `/domain-modeling` (GLOSSARY.md, ADRs when hard-to-reverse + surprising + real trade-off)
- Spec → `/to-spec` → `/to-tickets` (with `.scratch/<feature>/issues/` for local tracker)
- Design question → `/prototype` (primary source in `prototype/<name>` branch, captured on implementation issue)

## Context Hygiene

- Keep steps 1-3 in **one unbroken context window** (don't `/compact` until after `/to-tickets`)
- Each `/implement` starts fresh from its ticket
- `/compact` at phase boundary when near smart zone (~150k tokens)
- `/clear` only when next phase doesn't need this context's reasoning
- `/handoff` only for new harness / new directory / colleague / side task mid-phase (writes portable markdown: **not workspace**, save to OS temp dir: `$TMPDIR` / `/tmp` / `%TEMP%`)

## Key File Locations

- `GLOSSARY.md`: repo root (single context) or per-context
- ADRs: `docs/adr/` (system-wide) or `docs/<context>/adr/`
- Decisions → `GLOSSARY.md` + `docs/adr/` (lazy creation)
- Handoff docs → OS temp dir (not workspace): `/tmp`, `%TEMP%`, or `E:/TEMP/WIN10-PRONWKST/eric/opencode/`
- Prototype artifacts → `prototype/<name>` branch (primary source)
