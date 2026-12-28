# ADR 0001 — Static first, progressive enhancement
**Status:** Proposed for owner acceptance · **Date:** 2026-12-28

**Context:** The experience must make engineering capability memorable, but a hiring manager must not need animation, a GPU, or JavaScript to reach portfolio essentials. The private concept validated a procedural star chart on desktop, not all release conditions.

**Decision:** Build static, semantic, individually addressable pages, enhanced by native ESM and Canvas. All essential links are first-class HTML. Use a build-time registry contract and independent demo boundaries. Start without server/database or client framework; add tools only where justified by a documented decision.

**Alternatives:** SPA with 3D-first navigation (rich exploration but harms graceful degradation and discoverability); server-rendered app (useful for dynamic/personalized data but unnecessary for initial scope); website builder alone (quick prototype, weaker independently inspectable architecture).

**Consequences:** Requires careful static generation and enhancement contracts; conventional navigation is always maintained alongside visual map; initial stack is easier to host and inspect. Independent projects can use their own suitable stacks. Revisit if dynamic content, publishing volume, or rendering requirements demonstrate a need.

**Acceptance evidence:** Milestone 0.1 must prove a direct case study link works with JS disabled, star rendering failure leaves navigation available, and chart/index link to the same registry ID.
