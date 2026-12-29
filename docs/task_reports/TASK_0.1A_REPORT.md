# Task 0.1A — Static Observatory production shell

**Owner accepted Task 0.1A as the development baseline.** On 2026-12-28 (owner local time), the owner merged [PR #3](https://github.com/tborkholder/the-observatory/pull/3) into main at `81f089810bccefebc3d47c8b0f60036add002212`, confirmed checks passed, and requested Task 0.2 planning. Independent review of the revised shell included 18 passing Node tests, 15 passing [hosted browser tests](https://github.com/tborkholder/the-observatory/actions/runs/52411185739) and deterministic static artifacts; the owner reviewed the supplied desktop/mobile captures. This accepts the static-shell milestone, not release readiness or publication of additional content. Physical-device, hands-on keyboard, screen-reader, full contrast, performance and production verification remain open. The historical report below preserves its original pre-acceptance observations.

## Review corrections on PR #3

Codex addressed the three requested corrections on the existing branch after `b4e475c`. The original verification record follows below.

- `scripts/build.mjs` compares rendered attributes with reviewed URLs escaped by the same helper as `src/pages/shell.mjs`. Raw URLs still require exact approval and canonical credential-free HTTPS. The regression covers a two-parameter query in both evidence and project links, single escaping and rejection of an extra unreviewed parameter.
- The shell checks titles and descriptions independently across all routes. It normalizes whitespace and qualifies collisions with the route, reserving authored values first. Identical synthetic projects retain distinct metadata after reordering. Both regressions are in `tests/build.test.mjs`.
- `package.json`, `package-lock.json`, README, architecture and CI now reflect the Node 22.12.0 minimum required by the locked axe adapter. CI stays on the compatible Node 22 line. No dependency versions or interface design changed.

| Windows verification | Result |
| --- | --- |
| New tests before fixes | 16 passed, 2 failed as expected. Both findings reproduced |
| Node 22.23.2, `npm.cmd ci`, `npm.cmd test`, `npm.cmd run build` | Install succeeded, 18 passed, 0 failed or skipped, eight routes plus 404 |
| Node 22.12.0 via temporary npm cache, same commands in an isolated copy | Install succeeded, 18 passed, 0 failed or skipped, eight routes plus 404 |
| `npm.cmd run test:browser` | First attempt blocked before tests by an existing preview on 4173. Left it running. Changed only the port to 14173 in the temporary preview and Playwright config. All 15 passed in 15.6 seconds on the minimum runtime, 0 failed or skipped, including axe across Chromium, Firefox and WebKit |

The tracked preview port is unchanged. Manual review gaps and owner acceptance remain open.

## Objective and scope

Build an independently browsable static portfolio from one public registry. Based on main `841e695`, branch `feat/task-0.1a-static-shell`. Implementation `7bb8184` and verification tooling `828d828`. See the [task gates](../tasks/TASK_0.1A_PRODUCTION_SHELL.md). No deployment, hosting, DNS, star chart or changes to main. No scope deviations.

## Changes and rationale

- `src/content/{registry.json,studies.json,site.mjs}`, `src/pages/shell.mjs` and `src/styles/{site.css,planet.svg}` supply one candidate world, shared HTML, fast travel and an original static ringed planet. The private visual reference was unavailable. Owner visual comparison requested.
- `scripts/build.mjs` and `scripts/preview.mjs` use Node alone. Static documents preserve direct entry and history without a client router. A strict ID join and fixed plain-text sections avoid a rich-text parser. The original validator runs before rendering. Exact routes and allowlisted HTTPS links are checked before clearing disposable output. Failed writes clean up and the homepage is written last. This is a local rebuild, not an atomic deployment protocol. Restart preview after rebuilds.
- `tests/build.test.mjs`, `tests/browser/shell.spec.mjs`, `playwright.config.mjs`, `package.json`, `package-lock.json` and `.github/workflows/ci.yml` add isolated builds, Playwright 1.66.1 and axe adapter 4.14.1. [Proposed ADR 0004](../decisions/0004-browser-checks.md) explains why browser tools supplement Node tests. README, architecture and registry contract updated alongside this report.
- Reviewed [checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1) and [setup-node v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0). Resolved tags with `git ls-remote` and pinned full commits. CI keeps `contents: read`, disables credential persistence and runs install, tests, build and browser checks. No deployment step. Hosted results pending at report time.

## Executed evidence

Windows, Node v22.23.2, npm 10.9.8. Used `npm.cmd` and `npx.cmd`. Initial sandbox denied Node subprocess creation with EPERM. Reran with approved process access. Local and origin main matched at baseline.

| Check | Actual result |
| --- | --- |
| `npm test` before edits | 12 passed, 0 failed, 0 skipped |
| `npx playwright install chromium firefox webkit` | All three installed |
| Clean local `git clone --no-local --single-branch` at `828d828`, `npm ci` | Installed five packages, npm reported zero known vulnerabilities |
| Clean `npm test` | 16 passed, 0 failed, 0 skipped. Includes temporary builds, invalid paths and links, missing or mismatched studies, escaping, synthetic worlds, reordering, empty rebuild, metadata, file links and deterministic output |
| `npm run build` and `Get-FileHash` comparison | Eight routes plus 404, CSS, SVG and sitemap. All 12 SHA-256 hashes matched across working tree and clean clone |
| `npm run preview` | Served on loopback port 4173. Used for Chromium zoom checks and stopped |
| Clean `npm run test:browser` | 15 passed, 0 failed, 0 skipped in 15.1 seconds. Five tests each on Chromium 161.0.8219.4, Firefox 162.0.1 and WebKit 27.2 |
| `git diff main --check` and output inspection | No whitespace errors. No fixture names, private markers, script tags or commercial game material found in output |

Headless tests used JavaScript disabled for links, refresh, Back/Forward, unknown and wrong-case 404s, Tab/Enter through the skip link to projects and detail, visible focus, touch at 390 × 844, reduced motion and overflow checks at widths 320, 390, 720, 768, 1024 and 1440 with height 800. Separate script-enabled axe WCAG A/AA scans reported no violations on the eight routes and error page in each engine. This does not establish conformance.

**Defects resolved.** The first matrix produced 11 passes and four failures. WebKit on Windows skipped links with Tab. Explicit zero tabindex restored document order. Three layout assertions counted visible glyph overhang as vertical clipping. The corrected check distinguishes hidden overflow from visible text and still checks horizontal bounds. Rechecked with screenshots and the full suite. No known blocking functional defect.

## Visual review and remaining gaps

- Inspected Chromium landing captures at 320 and 1440 and the gold focus outline after keyboard input. Used a temporary Chromium profile at 200% zoom in a 1440 × 900 window. All nine documents had 712 CSS pixels of viewport and scroll width. The focused primary action and headline remained legible. Keyboard input was automated. Hands-on keyboard, screen-reader and physical mobile review remain open.
- Visual contrast looked clear in sampled captures. Calculated body text on the solid card base at 10.23:1, mint links at 12.23:1 and the primary button text against mint at 14.62:1. Gradients and all interaction states still need full manual review.
- Performance budgets, assistive technology, external availability, host-specific 404 configuration and production indexing remain release checks. No Lighthouse or field metrics claimed. Canonical URLs and sitemap use the intended domain. Preview is loopback only and pages request no indexing.

## Public content and accountability

The only world is the Observatory in development. The identity and LinkedIn destination follow the existing README. GitHub paths were checked against main. The résumé and AI work remain pending. No private packets, employment material, personal email, raw chats, commercial assets, downloads or demo claims were added. Fictional records stay in tests. The SVG was authored for this task without third-party media. Branding and creative content remain subject to [content rights](../../CONTENT_RIGHTS.md).

Codex implemented the shell, original illustration, tooling, checks, documentation and report under the owner's task brief. The owner retains responsibility for review, accuracy, rights and publication. Next recommendation is to review the PR, visual direction, content, ADR and outstanding manual checks against each gate. Record the owner's decision separately before proceeding.
