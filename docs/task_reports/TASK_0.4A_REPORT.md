# Task 0.4A — Final visual refinements and candidate re-verification

**Status** — Independent review and owner visual acceptance pending. Local and isolated verification only. No launch approval.

Codex implemented the approved [task](../tasks/TASK_0.4A_FINAL_VISUAL_REFINEMENTS.md) on `feat/task-0.4a-final-visual-refinements` from updated main `0084579b22c61a224f101f30a80f4a09f6e6fdaf` (planning update after accepted 0.4 `0ddadf6`). Implementation `535b0672e5d2fbdac20573c47d825488349dc631`. [PR #15](https://github.com/tborkholder/the-observatory/pull/15) requests Aurelia's independent review.

## A1–A3 · Findings, changes and evidence

- `src/pages/shell.mjs` and `src/styles/site.css` keep the decorative star and name centered inside one native home link. Shared wrapping and link decoration previously applied to the brand. Reproduced the hover underline. The header can wrap around the intact brand. Below 16rem the label can reflow beside the mark. Only the name underlines on hover.
- The old chart was enhanced and running on loopback in a visible Chromium tab. At 1440 × 900 with no motion preference, two samples 1.5 seconds apart differed at 19,604 pixels in the raw red channel with a maximum change of 10 levels. The old central glow was subtle. The same probe after refinement found 47,078 changed samples across the chart. Both system-reduced runs had zero changes. Raw channel counts include transparency. Separate opacity-aware browser tests verify visible changes by region. The owner's browser state and exact cause of the original observation remain unknown.
- `src/observatory/render.mjs` caches the sky, gradient stops and visible worlds' seeded lit spheres and small cloud strips. A warm six-second corona leaves the core fixed. Sparse seeded stars vary over four to eight seconds. Clouds drift on a twenty-second cycle clipped inside each sphere. The selected mint halo breathes over five seconds around a fixed outline. Geometry and semantic controls stay independent. Pixel generation is confined to texture creation. No runtime pixel reads or per-frame layout measurements.
- `src/observatory/motion.mjs` and `entry.mjs` retain one scheduler capped at 30 ambient draws/s. Elapsed eligible time wraps continuously after 120 seconds. Discrete redraws reuse the last phase. Inactive time never advances it. Existing backing limits, registry, page projection, controls and illustration fallback remain intact.
- `tests/chart.test.mjs` checks smooth deterministic cycles, wrap and frozen time. `tests/browser/chart.spec.mjs` checks green over black at 1.5 and 4.5 seconds in isolated regions, stable core and unselected surround, identical same-phase samples within each engine and texture writes. Real foreground pixels changed with stable control bounds, text, focus, selection and URL. Paused, system-reduced, offscreen, synthetic hidden and page lifecycle states stopped. Checked selection while paused, resize, preference changes, resume, absent observer, blocked modules, invalid data, failed canvas and 0/1/6/12-world isolated catalogs.
- `tests/browser/shell.spec.mjs` covers all ten routes plus 404, accessible name, star geometry, 44px minimum, hover, visible keyboard focus, Enter, click and tap. Inspected private Chromium captures at 320, 390, 768, 829, 1024 and 1440 CSS px, including desktop and mobile six-world long labels. Real Chromium tab zoom at 200% reduced 1424 CSS px to 712. All eleven pages retained centered brand children and no horizontal document overflow. Captures show a stronger corona, fixed labels and a quieter background. Private before/after, two phases, paused and reduced frames and a short pause/resume video stay outside Git and CI.

## A4 · Performance

Raw / gzip bytes from `node scripts/measure.mjs 4190`. JavaScript totals sum all six module responses including registry validation.

| Asset | 0.4 | 0.4A | Gzip change |
|---|---:|---:|---:|
| Chart and initial JS | 23,612 / 8,869 | 26,338 / 9,703 | +834 |
| CSS | 9,007 / 2,829 | 9,255 / 2,872 | +43 |
| Scene | 1,476 / 664 | 1,476 / 664 | 0 |

Passed 60 KiB chart, 150 KB initial JS and 50 KB CSS gzip ceilings. Local Chromium 161.0.8219.4, five fresh contexts, active motion, cache disabled, 390 × 844, 4× CPU, 100 ms latency, 200,000 B/s down and 93,750 B/s up. Tapped Next twice, Previous and Reset.

| Lab metric | Median | Range |
|---|---:|---:|
| LCP | 576 ms | 564–616 ms |
| CLS upper bound | 0 | 0–0 |
| Worst Event Timing interaction per run | 112 ms | 104–112 ms |

Within numerical lab targets. Prior medians were 616 ms, 0 and 128 ms. No field INP claim. Separately instrumented connected canvas clears in foreground animation callbacks at 1440 × 900 after warmup. Three real worlds drew 110 times in 5.002 s (mean 0.173 ms). Six fixture worlds drew 112 times in 5.005 s (mean 0.184 ms). Both p95 and maximum were about 0.3 ms in both samples. About 22 draws/s, no sustained long callbacks observed. These timings cover JS submission, excluding GPU completion.

## A5 · Verification and provenance

- Passed unchanged baseline after `npm.cmd ci` and `npx.cmd playwright install chromium firefox webkit`. 40 Node and 66 browser checks, build successful.
- First expanded run passed 42 Node and 80/81 browser checks. Firefox wrapped the label even at 768 px. Scoped the single-line rule to ordinary widths and kept the assertion. A separate mobile capture initially waited for an off-page fixture button. Retried with the visible selected long-label world.
- Final Windows run and independent clean local clone (Node 22.23.2, npm 10.9.8) each passed `npm.cmd test` 42/42, `npm.cmd run build` and `npm.cmd run test:browser` 81/81 (27 per engine including axe, focus, contrast, touch, keyboard, native download and no-JS). Zero final failures or skips. Clean install reported zero vulnerabilities. No dependency or workflow changes.
- Clean build matched local bytes. Two builds, `npm.cmd run review:pack` and `npm.cmd run review:verify -- <folder> <manifest-sha256>` verified 24 files twice with local manifest SHA-256 `01854aecc432e0c65766bd2ca6f35849e4bcc8028c783b56c3bb8cddf6a4636f`. Deferred résumé fixture built and verified 23. Both preview modes passed, including busy-port guidance, exact allowed bytes, redirects, MIME, CSP, caching, noindex and denial checks.
- Approved résumé 46,934 bytes, SHA-256 `ed4268bea1cce4c53a4899d6498daf25ec2257599c565e27d31b39c4a7ce8eae`. Share PNG 215,500 bytes, SHA-256 `8ed5a655c7d6a462ade08466f0e11d49b5fbc6b4665fe9710f514199c1a16161`. No changes to content or media.
- `scripts/smoke.mjs` now checks `Allow: GET, HEAD` on 405 only. `docs/operations/caddy/common.caddy` sets it only on that error. Ubuntu 24.04 under WSL, Caddy 2.11.9, isolated loopback, `node scripts/rehearse.mjs <verified-folder> <tested-sha> <manifest-sha256>` passed withdrawal, A, rejected inputs, induced failure, rollback A and B, restart, backup restore and both header policies.

[Implementation push CI](https://github.com/tborkholder/the-observatory/actions/runs/52679101937) passed. The [first PR job](https://github.com/tborkholder/the-observatory/actions/runs/52679136855) was still installing browsers at report commit time. A branch push does not issue a PR artifact. The [PR verification record](https://github.com/tborkholder/the-observatory/pull/15) carries the final run, tested merge checkout, artifact ID, manifest and ZIP hashes and extraction/rehearsal result for the report-inclusive commit. Committing those identifiers into the tested tree would produce a different checkout. Only a verified artifact from the final successful run is eligible for review.

## A6 · Owner review

On Windows run `npm.cmd ci` if needed, `npm.cmd test`, `npm.cmd run build` and `npm.cmd run preview -- 0`. Open the printed loopback URL. Hover the brand on About, Tab to the visible focus ring and press Enter to go home. Try a narrow screen and 200% zoom. With the chart visible in a foreground tab and motion permitted, watch the corona change within one to two seconds. Look longer for the scattered stars, slow bands and mint halo. Pause, select, resize and resume. System reduction should show a stationary enhanced chart and note. Without JavaScript expect the independent illustration and working HTML navigation.

**Blocked** — No outstanding automated blocker. Physical device and screen-reader access unavailable in this verification environment.

**Unexecuted or pending** — Human visual acceptance, independent review, real-device touch and accessibility review (including screen-reader names, announcements, focus order and motion comfort), field metrics and verification of a new main artifact after any owner merge. Retain the [operator checklist](../operations/RELEASE.md). No scope deviations, launch work, live infrastructure, DNS or deployment changes. Task 1.0 has not started.
