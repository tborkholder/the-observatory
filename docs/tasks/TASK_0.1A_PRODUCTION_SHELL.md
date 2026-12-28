# Task 0.1A — Static production shell and registry-driven routes

**Date:** 2026-12-28 · **Status:** proposed implementation brief, ready for owner review · **Milestone:** 0.1  
**Report:** `docs/task_reports/TASK_0.1A_REPORT.md`

## Objective

Produce the first working, independently buildable Observatory application. Establish a polished, accessible static site whose project navigation and independently addressable case studies come from one validated public registry. This is the first engineering demonstration, not the cinematic star chart or a production release.

Success means that a recruiter can navigate the site quickly with JavaScript disabled, an engineer can inspect the route/content architecture, and a future world can be registered without editing presentation modules.

## Required context and baseline

- Read [AGENTS.md](../../AGENTS.md), [README](../../README.md), [constitution](../CONSTITUTION.md), [architecture](../architecture/ARCHITECTURE.md), [registry contract](../specifications/PROJECT_REGISTRY.md), [roadmap](../milestones/ROADMAP.md), [ADR 0001](../decisions/0001-static-progressive-enhancement.md), [ADR 0002](../decisions/0002-public-source-and-content-rights.md), [ADR 0003](../decisions/0003-portable-vps-hosting.md), [rights policy](../../CONTENT_RIGHTS.md) and [AI collaboration](../../AI_COLLABORATION.md).
- Existing baseline: Node.js >=22, ES modules, dependency-free registry validator (`src/contracts/validate-registry.mjs`, `validateRegistry` and `projectPath`), JSON Schema, fictitious test fixture, 12 foundation checks and a CI workflow. Keep the fixture in tests; don't promote it to real evidence. Start by running `npm test` and report results.
- Private visual concept informs direction, not application code. If the approved visual reference isn't available, use a restrained original Observatory shell (deep celestial palette, luminous accents, generous whitespace, highly readable editorial typography and visible fast-travel links); record that assumption and request owner visual review. No asset scraping or copying another site's UI.
- Work on a short-lived branch from the approved main baseline, with focused commits. Do not deploy, connect to the VPS, edit DNS, use production secrets, expand the task, or merge your own implementation PR without the human owner's review.

## Deliverables

### A. Build and data boundaries

1. Add a dependency-light Node static builder with a clear `npm run build` entrypoint and a local loopback preview command `npm run preview`. No server dependency at runtime; generated `dist/` is disposable and ignored by Git. Use platform-neutral file operations; ensure stale generated paths do not survive successful rebuilds. Never remove paths outside the dedicated output directory.
2. Establish a public registry and public case-study content keyed by immutable project ID. Call the existing validator BEFORE publishing output. Missing or mismatched required case studies, unsupported/unsafe records, duplicate IDs/slugs, and unsafe generated paths fail the build with actionable errors and a nonzero status. Validate the complete candidate output before replacing a previously successful build, or leave a clearly failed/nonpublishable output. Keep renderer/layout concerns separate from content.
3. Use constrained structured plain-text content and context-aware HTML escaping for text, attributes, and links; no arbitrary HTML from records. No private data/drafts, raw chats, unapproved résumés, credentials, employer code/configuration, copied artwork, or private project attachments in source or output. Validate fixture-derived output using explicit synthetic labels. A placeholder is not a live demo or achievement.
4. Supply one public-safe candidate world about the Observatory itself, accurately described as in development; include only approved project identity and verified public source/process references. No unsupported impact claims. Test additional fictional worlds using isolated fixtures, not misleading portfolio content. If owner-approved content is unavailable, use a clearly labeled illustrative preview or an empty index, not invented real projects. Hoot & Co. remains commercial and separate: at most a reviewed description in a later editorial task; no playable build, source, assets or internal material.
5. Generated output must be deterministic for unchanged input, with stable derived URLs, semantic route HTML, distinct titles/descriptions and canonical route metadata. Generate sitemap/route manifest using the intended public URL contract but flag indexing and publication policy for release review; keep preview private. No build or runtime dependence on a public server or model provider.

### B. Semantic route shell and design system

Generate these directly accessible HTML routes (no client router or JS required):

| Route | Minimum content and behavior |
|---|---|
| `/` | Approved identity/tagline, concise engineering focus, direct project/About/résumé/contact access, restrained Observatory-oriented visual placeholder and featured world links |
| `/projects/` | Registry-generated list of all public candidate worlds; visible category/lifecycle and concise role; sensible empty state |
| `/projects/{slug}/` | Registry-derived title, role, lifecycle, structured case-study sections and only permitted/available links; breadcrumbs/back to index |
| `/about/` | Public-safe short intro; clearly defer unapproved professional claims |
| `/ai-engineering/` | Registered AI engineering work or honest empty/coming-soon state; distinguish planned from implemented |
| `/resume/` | Accessible overview or explicit pending-review status; no dead download button or private résumé packet |
| `/contact/` | Owner-approved public professional profile link where permitted; no guessed email, form, analytics or collection |
| `/behind-the-build/` | Public-safe source, architecture, collaboration and evidence links; distinguish existing infrastructure/contract checks from future UI/release work |

Use reusable document shell and render helpers, semantic header/nav/main/footer, descriptive links, consistent layout/type/spacing/color design tokens, visible keyboard focus, skip navigation and active-page indication. Do not build a generic résumé template; express the Observatory concept even before animation exists. Keep responsive content legible at 320px, 390px, 768px, 1024px and 1440px, including 200% zoom. Respect reduced-motion preference from first paint; no autoplay, background music, fake controls, irrelevant decoration, forced animations or hidden debug navigation. Preserve basic browsing without JavaScript or external services.

Add a friendly generated 404 page where supported by the static host/preview; unknown paths must return 404 in preview, not a false-success home page. Support exact trailing-slash deep links and avoid case collisions. External source links require safe HTTPS and reviewed destinations; missing links produce no button.

### C. Verification and CI

- Preserve the existing contract checks. Extend unit/build tests for invalid data, empty index, multiple worlds and stable paths, missing case-study data, HTML escaping, unsafe URLs, no stale output, route/metadata generation, internal link and generated-file existence, and deterministic rebuilds. Use temporary test directories; do not corrupt working data.
- Add a browser smoke suite (Playwright is the baseline planned tool; dev-only dependency with lockfile if adopted). Confirm landing/index/detail navigability, deep links, browser Back/Forward, keyboard access, focus visibility, JS-disabled links, reduced motion, narrow/wide viewport behavior and no horizontal overflow/clipping. Run Chromium, Firefox and WebKit where available, with mobile viewport coverage; record missing browser binaries or environment blockers. Run an initial accessibility automation scan if a justified dev dependency is available; report manual keyboard/contrast/zoom findings separately. No full conformance claim.
- Provide `npm test`, `npm run build`, `npm run preview`, and `npm run test:browser` (or clearly documented equivalent). New dependencies need rationale, locked versions, clean install instructions and no runtime framework by default. If dependencies are introduced use a lockfile and verify `npm ci`. Review current supported GitHub Actions checkout/setup-node versions and pin versions appropriate to the repository policy; preserve least-privilege `contents: read`. Extend CI with the actual build and test commands; keep deployment out of CI in this task.
- Validate generated links and output locally from a clean checkout; record actual Node/npm versions, browser/device profile, checks and pass/fail/skip counts. Do not claim a browser suite passed if not run. Report known accessibility/performance gaps; no synthetic scores.

## Acceptance gates (owner reviews each)

- [ ] Clean checkout can install any documented dependencies, pass foundation and new unit/build checks, and produce the same static artifact from the same inputs.
- [ ] Required routes are generated, valid links resolve; actual registry validates and drives index/detail links without duplication; adding a test world needs no template/renderer changes.
- [ ] Invalid registry or missing case-study data fails safely; generated content is escaped and contains no private/unauthorized material.
- [ ] Static page flow works with JavaScript disabled; deep links and browser navigation work; keyboard focus, layout, reduced motion, contrast, zoom and browser coverage have recorded evidence and gaps.
- [ ] Placeholder content/actions are honest; unapproved assets, career details and commercial game material excluded. Visual shell reviewed by owner against the Observatory direction, not treated as final chart design.
- [ ] CI definition updated and actual checks reported; README commands and relevant docs updated. No production, staging network exposure, credentials, DNS, or deployment changes.
- [ ] Report in the assigned path includes task ID, objective, changed files, design decisions/alternatives, commands/results, browser scope and blockers, defects and disposition, public-content review, AI contribution, and next recommendation. Owner approval recorded separately; do not claim acceptance yourself.

## Explicitly out of scope

Canvas/WebGL stellar navigation, animated worlds/galaxy engine, physics, authentication, dynamic backend, Django/PostgreSQL, model integrations, independent demo apps, hosting/DNS/TLS, actual release pipeline, SEO publication certification, commercial game distribution and full portfolio copy/asset approval. These have later milestones. No task 0.2 work until owner accepts the 0.1A gate.

## Coding-agent handoff

Implement only the work described here. Inspect code and tests first; if an architectural, rights, security or scope conflict occurs, stop and identify the decision needed. Read and respect repository instructions. Prefer the smallest complete testable implementation. Work in reviewable commits, run actual checks, deliver the report and summarize readiness, remaining defects and next steps. Do not self-approve or deploy.
