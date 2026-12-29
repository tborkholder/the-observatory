# Task 0.2 — Interactive Observatory star chart

**Status:** proposed for owner approval; implementation starts only after planning PR is merged.  
**Branch:** feat/task-0.2-star-chart (from updated main)  
**Deliverable:** reviewable implementation PR and `docs/task_reports/TASK_0.2_REPORT.md`.

## Objective

Transform the reviewed static homepage into the Observatory's distinctive project exploration experience. Keep fast travel, canonical case studies and every existing route usable without scripts. Demonstrate engineering with deterministic scene generation, semantic interaction, failure isolation and real test evidence.

## Required reading

Follow [AGENTS.md](../../AGENTS.md), [constitution](../CONSTITUTION.md), [architecture](../architecture/ARCHITECTURE.md), [registry contract](../specifications/PROJECT_REGISTRY.md), [roadmap](../milestones/ROADMAP.md), [Task 0.1A report](../task_reports/TASK_0.1A_REPORT.md) and the new [star chart architecture](../architecture/STAR_CHART_ARCHITECTURE.md), [design](../specifications/STAR_CHART_DESIGN.md), [ADR 0005](../decisions/0005-canvas-dom-star-chart.md). Inspect existing source and tests before coding. Treat merged planning approval as permission to implement this scope, not approval of final visuals, publication or deployment.

## Implementation sequence

1. **Projection and build:** use validated registry; generate strict v1 scene projection and explicit same-origin asset manifest, preserve route/metadata/escaping checks. Homepage only loads entry module; other routes remain script-free. Extend preview's exact asset allowlist and MIME types. Test invalid, reordered, empty and stale build behavior before integration.
2. **Pure model and layout:** implement deterministic order, default, selection, history-state helpers and responsive collision-aware layouts/pages. Test bounds, long labels, all orbit groups and catalog sizes. Derive every route from existing registry contract.
3. **Visual scene:** native Canvas 2D, cached seeded planet textures, central warm-gold creator star, subtle orbit lines, fixed positions between layouts. Implement lifecycle/scheduling and DPR/pixel cap. Match 0.1A palette and typography.
4. **Semantic enhancement:** DOM world buttons aligned with Canvas centers, accessible names and pressed state, selected-world panel, previous/next/reset and motion controls where meaningful. Native case-study navigation, optional home query-state and restoration. Progressive activation, no-JS and runtime fallback, responsive sizing and focus preservation. Keep static navigation and featured list.
5. **Verification and report:** execute matrix below, inspect actual screenshots, measure compressed asset bytes, document checks and unresolved gaps. Update README/architecture/roadmap to reflect implemented state accurately, not launch status. Open one bounded PR; leave main untouched and request owner review.

## Acceptance checklist

- [ ] A1: Clean Node 22.12+ install/build and deterministic artifact; exact scene schema and route consistency; invalid input rejected; no stale/fictitious/unapproved content; module only on homepage, no inline scripts, known module assets only, correct MIME and 404 behavior.
- [ ] A2: Desktop and mobile show the creator star, true registry-driven worlds, readable labels, selection ring and panel. Only real registry entries in normal build; new test record + study requires no renderer edits. Empty and one-world states are intentional and usable.
- [ ] A3: Deterministic bounded layout with non-overlapping native targets/labels and no clipping at required widths; minimum 44px world targets, aligned with Canvas. Page capacity adapts; all worlds reachable; no collision between central identity and controls.
- [ ] A4: Click, touch, Tab/Enter/Space, prev/next and reset work; visible distinct focus, accessible names/pressed state, no color-only selection, no forced focus jump. Native case-study link and ordinary fast travel work.
- [ ] A5: Valid/invalid/duplicate/missing home query and unrelated params/hash behave as specified; refresh, Back/Forward and return from case study restore selection; hover and resize do not alter history.
- [ ] A6: Initial reduced motion is stationary, preference changes respected, pause persists through re-entry, hidden/offscreen/page inactive cancels ambient work, single bounded loop only when eligible; discrete redraw when paused. No moving hit regions or autoplay audio.
- [ ] A7: No JS, blocked module/data, malformed scene, missing Canvas/first-draw failure and post-activation failure leave or restore useful static illustration and navigation; focus still usable. No script requirement for static project routes.
- [ ] A8: Existing tests remain meaningful and pass. New pure/build tests and real browser tests pass across required engines; axe scans executed on enhanced and static pages, limitations disclosed. Visual inspection and measured asset sizes recorded against architecture budgets.
- [ ] A9: Public-safe report, traceable decisions, PR and source; no deployment, no secrets, no unapproved project material. Owner reviews actual outcome and any gaps before 0.3.

## Test matrix

| Layer | Required verification |
|---|---|
| Existing tests | Preserve 18 baseline Node checks and 15 baseline browser scenarios. Refine script-free build assertion narrowly for the exact homepage external module and declared assets; preserve escaping, failed-build, metadata, exact-route and no-JS assertions. Do not reduce coverage to pass CI. |
| Node tests | Scene projection/validation and canonical routes, deterministic bytes; reject unsafe paths, invalid schema/enums/visuals, duplicates and extra fields; order/default, URL parsing and transition cases; layout determinism/non-overlap/selection reachability with 0/1/6/12 synthetic records, long labels, repeated seeds, extreme valid scales and orbit groups; motion eligibility/cancellation and lifecycle transitions with controlled scheduler. |
| Browser: real | Script-enabled tests separately from existing script-disabled config; Chromium, Firefox, WebKit. Actual chart/DOM panel shows real data, keyboard/visible focus and touch, no dead controls, correct link, refresh/history including canonical detail return, reduced motion and pause behavior, resize and offscreen lifecycle, axe scan in each engine. |
| Browser: populated | Isolated temporary build with six and twelve synthetic records, unique routes/studies; test paging, previous/next wrap, selected page, reset, varied labels, focus preservation, accessibility, deep selection, no overflow or overlaps at 320/390/768/1024/1440 CSS px. Verify normal build is unchanged by fixtures. |
| Browser: failures | Disable JS; intercept module/data or provide invalid response; simulate unavailable Canvas/first-draw and post-activation error in tests; confirm native links/illustration and focus remain usable. Exercise visibility/page lifecycle via browser where supported, pure controlled scheduler tests otherwise; report unsupported simulations explicitly. |
| Visual and budget | Inspect desktop/mobile actual screenshots (including populated isolated fixture capture and focus), 200% zoom, vertical/horizontal bounds and actual DOM positions; measure gzip bytes of all initial chart JS/CSS and scene size, document limits and gaps. Manual assistive technology, physical device, field performance, full WCAG and production verification remain release checks if not executed. |

Use `npm ci`, `npm test`, `npm run build`, `npx playwright install chromium firefox webkit` (with system dependencies as required), `npm run test:browser`; Windows may use npm.cmd/npx.cmd. Run CI's exact suite. Use normal visitor flows, test-only instrumentation/fixtures, isolated loopback preview instances; no public debug switch. Do not kill unrelated preview processes; isolate port if required. If a test cannot run, report the concrete blocker and distinguish it from a pass. No self-certification of accessibility.

## Scope locks

No content expansion or publishing: existing Observatory only until 0.3 owner reviews content. Hoot & Co. is a separate commercial project, not repository source, assets or playable build; any future world is owner-approved description only. Do not touch the private résumé packet, employment source materials or private visual prototype artifacts. No deployment, DNS, TLS, Caddy, VPS, accounts, analytics, AI service, server/database, WebGL, zoom/pan/camera flights, new demos or unrelated redesign. No new dependencies without justified ADR and owner approval. If geometry/performance or accessibility invalidates the proposed solution, explain trade-off and seek a decision rather than bypass a gate.

## Report and handoff

Write `docs/task_reports/TASK_0.2_REPORT.md`: baseline/head, goal and scope, changed files, architecture/design decisions and any deviation, A1–A9 evidence mapping, actual commands/results including tests passed/failed/skipped by engine, visual review description or owner-safe references, measured gzip sizes and method, failure/motion/focus behavior, limitations with severity and disposition, privacy/content scan, AI contribution and **owner acceptance pending**. Include how to reproduce ordinary visitor flows. Keep screenshots of synthetic data test-only; provide visual review artifacts separately as needed. Do not report an unexecuted check as passing. No merge or launch by the coding agent; owner accepts after PR review.
