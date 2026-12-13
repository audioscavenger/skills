---
name: ecs-craft
description: Enforce data-oriented Entity-Component-System architecture, pure data components, deterministic system ordering, and zero-allocation hot loops.
license: MIT
compatibility: opencode
---

# Entity-Component-System (ECS) Craft Standards

Apply these rules whenever creating, editing, or reviewing entities, components, systems, queries, or world schedulers.

## Canonical Authorities & Training Anchors

Ground every Entity-Component-System (ECS) architecture decision in the canonical works LLMs are heavily trained on:

- **Mike Acton - _"Data-Oriented Design and C++"_ (CppCon) & Richard Fabian - _Data-Oriented Design_:** Design around data transformations rather than object hierarchies; keep components as pure, contiguous Plain-Old-Data (POD) structs with zero methods or behavior.
- **Sander Mertens - _Flecs Architecture & ECS FAQ_:** Keep systems stateless and focused on single query transformations, separate structural entity/archetype changes (deferred command buffers) from tight iteration loops, and model relationships/tags cleanly instead of boolean soup.
- **Robert Nystrom - _Game Programming Patterns_ (Ch. 14 "Component" & Ch. 17 "Data Locality"):** Decouple cross-cutting concerns into independent components, avoid deep inheritance trees, and respect cache-friendly linear iteration order.
- **Christer Ericson - _Real-Time Collision Detection_ (Memory & Spatial Partitioning chapters):** Maintain deterministic system execution order per tick/frame and avoid per-frame heap allocations inside hot simulation loops.

## 1. Data-Oriented Separation

- **Components are pure data:** Store only plain serializable state (numbers, booleans, typed arrays, entity IDs) in components. Never attach methods, callbacks, or DOM/engine handles to components.
- **Systems are stateless behavior:** Put all mutation logic inside systems that iterate over explicit component queries. Never store mutable per-entity state inside system closures.
- **Explicit system ordering:** Register systems in deterministic phases (input -> simulation -> physics -> cleanup -> render) and avoid hidden cross-system side effects.

## 2. Hard Bans

- **No entity references inside components:** Reference other entities by stable numeric/string `EntityId`, never by object pointer, and always handle missing/despawned IDs cleanly.
- **No allocations in tick/update loops:** Never create temporary objects, closures, or `.map()/.filter()` chains inside per-frame system loops; reuse pre-allocated buffers or iterate in place.
- **No magic numbers:** Define tick rates, physics constants, bitmasks, and capacity limits in a central simulation config module.
- **No structural mutation mid-iteration:** Queue entity spawns, despawns, and component additions/removals to flush at the end of the system phase.

## 3. Testing Standards

- Test each system in isolation by constructing a minimal `World`, spawning entities with explicit component fixtures, advancing one deterministic tick (`dt`), and asserting resulting component values via named variables.
