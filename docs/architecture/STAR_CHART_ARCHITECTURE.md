# Observatory star chart — architecture v0.2

**Status:** proposed for owner review · **Date:** 2026-12-28  
**Baseline:** merged Task 0.1A, PR #3, main `81f089810bccefebc3d47c8b0f60036add002212`.

This specification specializes the [architecture](ARCHITECTURE.md), [constitution](../CONSTITUTION.md) and [registry contract](../specifications/PROJECT_REGISTRY.md). See [visual and interaction design](../specifications/STAR_CHART_DESIGN.md), [ADR 0005](../decisions/0005-canvas-dom-star-chart.md) and [implementation task](../tasks/TASK_0.2_INTERACTIVE_STAR_CHART.md). No change to canonical routes, hosting or constitutional rules.

The [0.4B homepage design](TIME_MACHINE.md) supersedes the persistent panel, initial composition and presentation behavior below. The original interaction contract remains here for historical context.

## 1. Boundaries

```mermaid
flowchart TD
  R[Public registry + case studies] --> V[Existing build validation]
  V --> H[Static pages and project links]
  V --> J[Versioned scene projection]
  J --> M[Scene model and selection]
  M --> L[Responsive layout]
  L --> C[Canvas 2D visuals]
  L --> D[Native DOM world buttons]
  D --> M
  M --> P[On-demand project dialog]
  M <--> U[Home URL and browser history]
  P --> H
  T[Motion and lifecycle policy] --> C
```

Build emits HTML routes independently of the chart. Only the landing page loads the enhancement, with one external same-origin ES-module entry point. Content and static navigation remain available immediately. No framework, bundler, backend, WebGL, external image/model service, analytics, client router or new runtime dependencies. Use the existing Node version and dev-only browser tooling.

Suggested modules (names may vary with documented rationale):
- Build projection: use existing registry validation and canonical route helper; generate minimal public scene JSON; extend explicit generated asset/preview allowlists.
- `src/observatory/model.mjs`: strict scene validation, deterministic ordering, selected ID, paging and URL/state helpers; pure where possible.
- `layout.mjs`: CSS-pixel geometry from ordered worlds, viewport and measured label/button bounds; no rendering, timers or history.
- `render.mjs`: Canvas drawing and cached deterministic texture generation; no navigation, DOM event handling or authoritative state.
- `motion.mjs`: scheduling and lifecycle policy, independent of selection.
- `controller.mjs` / `entry.mjs`: enhance home, native controls, panel, browser history, geometry measurement, cleanup and fallback.

Use small functions, one controller-owned state, no global event bus. Make helpers testable without a browser. Keep production chart styles in the existing CSS or an explicitly built same-origin stylesheet; do not load styles for unsupported actions.

## 2. Scene contract and safety

Generate `dist/observatory/scene.json` from validated registry in the same deterministic build as static pages. Version 1 shape:

```text
{ schemaVersion: 1, worlds: [
  { id, slug, path, title, summary, role, category, status, featured,
    visual: { seed, palette, scale, orbitGroup } }
] }
```

Copy fields faithfully, deriving path with the existing canonical project route helper; no second authored registry. No evidence bodies, arbitrary URLs, case-study duplication, raw/private metadata or simulated projects. The renderer uses only this versioned projection. Validate exact known fields, version, uniqueness, types, strings, slug/id rules, enums and visual limits consistent with registry; path must equal the canonical same-origin project path for the validated slug. Reject malformed responses rather than partially rendering untrusted data. Empty scenes are valid and retain the static page. Never read private inputs or augment scene data with remote requests.

Build only the small set of named modules/assets needed by imports; check the expected module reference and assets before replacing dist. Verify static and scene routes agree in tests, generate stable bytes across clean builds, and remove stale outputs with existing build semantics. Extend local preview to serve exact chart asset paths with correct JavaScript/JSON MIME types while retaining loopback, noindex, nosniff and exact-route/404 behavior; do not expose arbitrary source or files. Keep the no-inline-script and escaping guarantees. Insert plain text via textContent; assign validated href and numeric geometry through explicit DOM properties. No dynamic innerHTML, string-built CSS from records, eval or network credentials.

## 3. Deterministic identity, layout and paging

- Sort all worlds by ascending orbitGroup then ASCII ID. Default is the first featured world in that order, otherwise the first world; empty means none. Selection uses immutable ID, with slug only for URL representation. Seed controls procedural appearance and candidate placement, never ordering or meaning. Same input records, dimensions and measured label metrics produce repeatable results regardless of registry order.
- Use bounded angular/radial candidate slots on quiet elliptical orbits with central-star exclusion. Derive reasonable planet radius from scale, clamped to bounds. Account for full native button and label rectangles (wrap long labels), at least 44 by 44 CSS-pixel actionable area and an approximately 8px separation from neighboring targets and chart edge. A valid layout keeps all visible targets, labels and identity clear and aligned with visual centers. Never shrink actionable targets to resolve crowding.
- Capacity starts at up to six worlds when chart width is at least 640 CSS px, four at 440–639, two below 440. Reduce capacity deterministically to a feasible value, including one. Determine a feasible shared capacity for all contiguous pages at given bounds, so crossing a page boundary does not unexpectedly strand selection; derive the page from the selected index and capacity. A bounded search can fall back to static mode if even one cannot fit. All records remain reachable via previous/next and project index. No dummy worlds to fill space.
- Resize using measured chart bounds and labels (ResizeObserver or equivalent), recalculate backing store and draw only when needed. Preserve selection and focused control where feasible; when a focus target must disappear, move focus to its replacement or a meaningful chart/fast-travel control. Do not pull focus merely on page load or resize.
- Use CSS-pixel coordinates consistently for DOM overlay and Canvas; limit effective DPR to 2 and backing canvas to about 2 million pixels (lower scale as needed). Interaction is never dependent on pixel hit testing.

## 4. Selection and URL contract

Home supports optional `?world=<slug>` as preview state, not the identity of the project. Canonical detail link remains `/projects/<slug>/`. Use URL/URLSearchParams and History APIs on the same origin.

| Event | Model and navigation behavior |
|---|---|
| Initial load, refresh, history restoration | Exactly one known, valid world parameter selects that world; absent, duplicate, unknown or malformed value selects default. No automatic history rewrite or redirect. |
| World button (click, Enter, Space) | Select associated ID and show panel. User selection of a different world pushes one history entry with its slug. Clicking an already selected world is a no-op. |
| Previous / Next | Wrap over the complete ordered registry; reveal selected page. Same history behavior as world button. |
| Reset selection | Return to default and remove world parameter; push once if state or relevant URL actually changed. |
| Back / Forward, pageshow | Re-derive from URL and restore without pushing history. Native detail navigation and return remain ordinary browser navigation. |
| Hover, focus, animation, layout | Never select or change URL. |

Preserve unrelated query parameters and fragment. Do not force scroll or focus to the panel when selecting; use a short polite live announcement for intentional changes, not animation. Native buttons expose accessible project names and aria-pressed state; selection is distinguishable without color. The panel uses a normal link to the exact canonical detail route. No custom keyboard trap or navigation-only canvas region.

## 5. Activation, rendering and lifecycle

The static hero illustration and ordinary project links render without JS. The enhancement remains hidden until scene validation, usable bounds, Canvas context/first draw and DOM controls are ready. On failure (missing/blocked script or JSON, invalid scene, unsupported Canvas, impossible layout, runtime exception), retain or restore static illustration and links; remove interactive shell, cancel work and restore meaningful focus if it was within removed controls. No spinner that blocks navigation. Keep navigation visible even when chart is active. Avoid a large layout shift when replacing illustration. With zero records, do not activate or present dead controls.

- On first draw read prefers-reduced-motion. Use stationary planets and labels for 0.2; ambient twinkle/glow only, no positional animation, physics or automatic flythrough. Procedural planet textures are computed from seeds and cached, not regenerated randomly per frame.
- Motion eligibility = user has not paused AND no reduced-motion preference AND document visible AND chart onscreen AND page active AND chart ready. Respond to media-query, visibility and intersection changes. If suitable observation is unavailable, keep a static chart. Use one requestAnimationFrame loop, target at most 30 ambient draws/sec; cancel when ineligible, redraw on discrete selection/layout changes even when stationary. Initial frame must already respect preference. Explicit pause survives viewport/visibility changes; system reduced motion cannot be overridden by Resume. Handle pagehide/pageshow including bfcache, and clean up observers, listeners and pending work. No audio.
- Conserve memory, cap drawing size, avoid per-frame DOM/layout work. The chart's compressed module sum should be at most 60 KiB (within site-wide <=150 KB first-load JS goal); combined compressed CSS target <=50 KB. Measure gzip bytes and scene JSON on actual build; report method/results. No made-up performance score or certification. Release metrics remain governed by the parent architecture.

## 6. Verification seam

Pure tests cover projection and scene validation, malicious input, order/default/selection and URL transitions, page reachability and deterministic layout with varied bounds and measured long labels, 0/1/6/12 records, repeated seeds, scale limits and all orbit groups. Browser tests exercise the live DOM and Canvas, verify actual bounding rectangles and alignment, focus, touch, history, motion eligibility and failure restoration. Inject synthetic worlds only into isolated test builds; never ship them. See the task for the complete evidence matrix.

## 0.4A clarification

The existing ambient-only policy permits more perceptible renderer-local solar, starfield, procedural surface and selection effects per [Task 0.4A](../tasks/TASK_0.4A_FINAL_VISUAL_REFINEMENTS.md). Keep the same seeded appearance, static geometry, single <=30 fps eligibility scheduler, bounded cached textures/layers, no per-frame DOM layout or full texture regeneration, no relaxed CSP. Validate visible frame differences as well as suspended draws, fixed control bounds and stable state across animation. This does not alter registry/schema, runtime boundaries or the release architecture.
