# ADR 0005 — Registry-driven Canvas visuals and semantic DOM chart

**Status:** Accepted for Task 0.2 implementation through owner merge of planning PR #4 and implementation PR #6; production launch remains pending  
**Date:** 2026-12-28

## Context

Task 0.1A delivered static routes, registry validation and a reviewed shell. The next milestone needs distinctive world exploration without compromising direct links or accessible navigation.

## Decision

Use a minimal versioned build-generated scene projection, deterministic Canvas 2D visuals, aligned native DOM project buttons and a native-link selected-world panel. Separate layout, selection, renderer and lifecycle. Responsive page capacity prevents label/target crowding, with all worlds reachable by ordered controls and static index. Store optional preview selection in the home query; project identity remains its canonical case-study path. Ambient motion is stationary-target, preference-controlled and suspended offscreen. The original static hero remains the fallback.

[Architecture](../architecture/STAR_CHART_ARCHITECTURE.md) defines technical contracts; [design](../specifications/STAR_CHART_DESIGN.md) defines experience; [task](../tasks/TASK_0.2_INTERACTIVE_STAR_CHART.md) defines verification.

## Alternatives and consequences

- A Canvas-only interface would require custom hit-testing, focus and accessibility reconstruction. HTML-only illustrated cards preserve semantics but do not deliver the mapped scene. A Canvas visual layer plus DOM controls provides both; alignment and resize behavior now require explicit geometric tests.
- SVG or WebGL could render worlds, but no new rendering stack is needed for this procedural scene. Canvas introduces memory and motion budgets; keep backing size bounded and render on demand when paused.
- A camera/pan/zoom system is more immersive but complicates touch, keyboard and mobile limits. Stable layout with bounded paging trades simultaneous visibility for legibility and keeps navigation testable.
- A client router or backend would add state and deployment complexity without solving a requirement. Native URLs and a static artifact preserve portability.

No new runtime dependencies, no private content, no deployment or claim of accessibility conformance. Revisit only with measured constraints and owner review.
