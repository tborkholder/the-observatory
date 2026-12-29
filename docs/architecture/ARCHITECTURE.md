# The Observatory — Architecture
**Version:** 0.1 · **Status:** proposed baseline · **Date:** 2026-12-28

## 1. Architectural intent
Native browser capabilities showcase the owner's frontend architecture experience. The production baseline is an independent, portable static web application, not a ChatGPT-specific runtime. The private v0.1 visual concept informs visual direction but is not the production code contract.

```mermaid
flowchart TD
  R[Public project registry + case study content] --> V[Build-time validation]
  V --> B[Static site generator]
  B --> H[HTML routes + metadata]
  B --> A[CSS, ES modules, public assets]
  H --> N[Accessible project index and case studies]
  A --> S[Star-chart enhancement]
  R --> S
  S --> N
  N --> D[Optional independent demonstrations]
  G[GitHub source, ADRs, task reports] --> P[Behind the Build]
  P --> H
  H --> T[Static hosting]
```

No server, database, authenticated visitor account, model API or third-party analytics in v1.0 by default. Resume/contact are public-approved static content; no personal data collection beyond basic hosting logs. Future capabilities need ADR and threat review.

## 2. Layers and boundaries

| Layer | Responsibility | Explicitly not responsible for |
|---|---|---|
| Public content | Stable IDs, aliases, slugs, case study content and verified evidence; project registry contract. | Coordinates based on screen size, runtime fetch credentials, private source attachments. |
| Build/validation | Validate contract; generate semantic route HTML, canonical metadata, sitemap and static artifact; fail closed on malformed content or disallowed links. | Runtime personalized content, intentionally undisclosed drafts. |
| Presentation shell | Header, navigation, landmarks, typography, design tokens, contact/résumé links. | Project-specific rendering logic or game simulation. |
| Star chart | Derive scene positions and visual styling from registry, responsive layout, Canvas rendering, optional enhancements. | Acting as sole source of navigation, determining truth of content, storing personal data. |
| UI components | Native custom elements only when reusable encapsulation is beneficial; HTML links/buttons remain primary; clear DOM events and property contracts. | A global mutable state monolith or reinventing browser semantics. |
| Projects/detail | Static deep-linkable case studies, breadcrumbs, evidence cards, implementation stories, optional lazy demo mounts. | Privileged access to other project apps. |
| Demonstration boundary | Open standalone site or use an isolated same-origin demo module; no privileged credentials or untrusted input as HTML. | Required portfolio navigation or uncontrolled third-party execution. |
| Behind the Build | Public-safe summaries linked to source, ADR, tasks and test evidence, release provenance. | Raw chats, secrets, unreviewed agent logs, private employer materials. |

## 3. Initial stack
- Semantic HTML5; CSS with custom properties, grid/flex, responsive layout and accessible state; native JavaScript ES modules.
- Native Web Components for genuinely repeated UI elements as justified, not every element; keep initial HTML accessible before upgrade.
- Canvas 2D procedural star chart as the first enhancement; deterministic texture seeds, render loop separated from navigation. Optional WebGL later only if performance, accessibility and code ownership justify it.
- Node.js 22.12.0+ for local tooling, validation and a minimal static generation step. Begin with a buildless-at-runtime design; choose Vite or other dev/build dependencies only when milestone 0.1 identifies a concrete need and records an ADR. Pin versions and lockfile when introducing dependencies.
- Node test runner for pure functions/contract tests; add Playwright desktop Chromium, Firefox and WebKit plus mobile viewport tests and accessibility automation as part of milestone 0.1. Do not claim execution before installed/run.
- GitHub public source, short-lived branches, reviewable commits and CI. Initial portable VPS hosting direction selected in [ADR 0003](../decisions/0003-portable-vps-hosting.md); the private host smoke test is recorded in the [operations runbook](../operations/VPS_RUNBOOK.md). Production deployment remains gated on milestone 0.4 verification and owner-approved launch; no DNS changes in foundation. The proposed [release-hardening design](RELEASE_HARDENING.md) sets the identical-byte candidate, environment-specific HTTP policy and isolated rehearsal requirements.

## 4. Planned source layout

```text
src/
  contracts/              public registry schema + validation
  content/                project records and case-study content only
  pages/                  static route templates
  components/             reusable interactive components
  observatory/            chart scene, layout, render, control state
  styles/                 tokens, shell, components, responsive CSS
  demos/                  lightweight, isolated, original demonstrations
public/
  assets/                 approved public assets and attribution
  resume/                 approved public résumé (never raw resume packet)
scripts/                  validation, generation, preview, verification
tests/                    unit, contract, accessibility, browser tests
docs/                     constitution, architecture, ADRs, specs, reports
dist/                     generated; not committed
```

Task 0.1A implements content, contracts, static pages, styles, build and preview scripts, and tests. Task 0.2 adds a homepage-only enhancement in `src/observatory/`. Task 0.3C adds one [reviewed résumé download](../specifications/CONTENT_AND_EVIDENCE.md). Demos remain future work. See [ADR 0004](../decisions/0004-browser-checks.md) for development tools and the [specialized architecture](STAR_CHART_ARCHITECTURE.md), [design](../specifications/STAR_CHART_DESIGN.md) and [ADR 0005](../decisions/0005-canvas-dom-star-chart.md) for the chart.

## 5. Information architecture and URL contract
| Route | Content | Non-JS behavior |
|---|---|---|
| / | Identity, primary CTA, enhanced stellar scene, featured worlds | Ordinary link list and clear navigation. |
| /projects/ | Filterable/searchable project index | All public project links and categories. |
| /projects/{slug}/ | Individual case study and demo/source links | Full content, accessible links and readable evidence. |
| /ai-engineering/ | AI-assisted project collection and methodology | Complete explanatory list. |
| /about/ | Experience, skills, philosophy | Readable semantic page. |
| /resume/ | Short professional overview + approved PDF | Direct download by normal link. |
| /contact/ | Verified contact channels | Ordinary external links. |
| /behind-the-build/ | Architecture, development process, public milestone evidence | Readable summaries and source links. |

Permalinks are stable, lowercase kebab-case and canonical. Do not use fragments as the sole project identity. Chart selection can update URL with a stable project target; Back/Forward, refresh and deep-link behavior must be deterministic. If a project is renamed, preserve a redirect or site-supported alias. 404 and missing demo states must be understandable.

## 6. Registry contract
See [PROJECT_REGISTRY.md](../specifications/PROJECT_REGISTRY.md). The registry is the sole public catalog of worlds. Each public record has stable slug/id, lifecycle, featured flag, display category, teaser, role, tags, explicit claim provenance and visual configuration. Static detail pages and chart nodes share IDs and routing. Draft-private records must not be included in source, assets or deployed JSON. Validate URLs, duplicate slugs and category, publication state and media provenance at build. Rich text should be generated from approved structured content or a constrained sanitized Markdown pipeline; never insert arbitrary executable HTML.

## 7. Rendering and interaction
- Task 0.2 implements the accepted [scene, layout, URL and lifecycle contracts](STAR_CHART_ARCHITECTURE.md). The build and preview share an explicit asset list. The scene reuses registry validation and path derivation. The entry module owns DOM and history, the layout measures in CSS pixels, the renderer caches visible textures and the scheduler controls ambient frames.
- Star renderer is visual-only; accessible HTML anchors/buttons correspond to visible project worlds. Selection state uses stable project IDs. No mouse-only interactions or hidden canvas hit regions.
- First render: static shell and basic project index. Enhancement initializes lazily after shell is actionable. Missing Canvas, device capability, blocked JS, render exception or low-power conditions must leave the project links usable.
- Scene layout calculates world positions with bounded size and label collision strategies at each breakpoint; snapshot/viewport QA checks labels and hit targets. Use deterministic seeds for repeatable rendering.
- Pause when document becomes hidden or chart offscreen (IntersectionObserver and visibility); preference change is observable. Provide explicit motion controls; no surprise autoplay. A focus target must not drift while keyboard-focused.
- Keep animation time separate from selected project; navigation actions are discrete and testable. Optional transitions are skippable; motion preference and explicit fast travel override them.
- Component state local unless a demonstrated cross-component need. Pure layout and registry helpers support deterministic tests.
- Case-study route must be available independently of animation and visitor must be able to return to index/scene. Native dialogs, if used for preview only, handle focus trapping, Escape and focus restoration; deep routes remain canonical.

## 8. Security and privacy
Public data only; no API keys or personal contact data in browser bundles; .env files ignored; never commit secrets even if later deleting them. Verify generated artifact and source history pre-release. Avoid unsafe HTML injection; use textContent for plain content and context-aware escaping. Use approved assets with rights/license metadata. Restrict external URLs to https and intended host when appropriate; noopener for new windows. Use CSP and security headers supported by host, avoid unsafe-inline scripts and unknown third-party code, configure a restrictive default policy. If later embedding demos, use sandbox/allowlist and review postMessage origin/shape. Never accept live user secrets or arbitrary model output as execution in the portfolio. Log only public-safe telemetry (none by default). Consent and retention require owner decision.

## 9. Performance and accessibility verification targets
Initial targets are budgets, not measured achievements. Aim for Lighthouse mobile test under controlled agreed conditions: LCP <=2.5s, CLS <=0.1, INP <=200ms when measurable; report device profile, run count, throttling and actual results, not just a score. INP normally needs interaction measurement and cannot be inferred from a single Lighthouse run. Target first-load compressed JS <=150 KB and CSS <=50 KB (up to budget exceptions documented); heavy demo payloads not in initial route. Use optimized images, responsive sizing, lazy loading, no dependency-heavy runtime unless justified. Minimum practical interactive target 44x44 CSS pixels where possible, with visible focus, no text clipping at 200% zoom, controlled contrast, semantic HTML, and WCAG 2.2 AA target. Test 320/390/768/1024/1440px, touch, keyboard, reduced motion, JS-disabled and renderer failure; page content and links survive. Check browser matrix and real mobile where available; record gaps.

## 10. Build, CI and deployment
Task 0.3 proposes [content and evidence](../specifications/CONTENT_AND_EVIDENCE.md) and a [review preview lane](REVIEW_PREVIEW.md) with tested static artifacts and optional private staging, documented in [ADR 0006](../decisions/0006-review-artifacts-and-private-staging.md). No live hosting/exposure or content approval follows from planning.

Foundation runs `npm test` for registry checks and documentation integrity. Implementation milestone adds deterministic build, static-route and broken-link tests, browser smoke and accessibility checks. CI gates use least privilege (contents: read); pins dependency versions and uses lockfile. No production deployment initially. Future deploy from reviewed main commit/tag after owner approval; staging URL, build artifact checksum and output content scan; record release version/commit and verification. Prior hosting backup, DNS records and rollback step verified before changing theborkholder.com. Never publish an artifact containing drafts or secrets.

## 11. Decisions still to settle
- Public résumé and contact details, exact portfolio claims/metrics and project asset permissions.
- TLS/DNS control and cutover verification; reviewed CI deploy strategy and rollback. Initial VPS provider direction selected in ADR 0003.
- Star-chart design, animation intensity, mobile paging and selection behavior proposed in the 0.2 specifications; owner approves plan and reviews implementation visuals.
- Whether an explicit bundler, CSS preprocessor, third-party testing suite, static generator or WebGL is justified.
- License and publication scope for each standalone application.

Resolve each before it becomes a release dependency; record in ADR or owner-approved specification. No assumption that all source is open or all demos are live.
