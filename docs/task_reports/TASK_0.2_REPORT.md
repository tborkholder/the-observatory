# Task 0.2 — Interactive Observatory star chart

**Owner acceptance:** on 2026-12-29 the owner confirmed successful checks and merged [PR #6](https://github.com/tborkholder/the-observatory/pull/6) at `ada1d66020671eec6532cec06790cc76d9b40ce1`, then authorized 0.3 planning. Independent reviewer verified the exact corrected head, 23 Node tests, 19 deterministic artifacts, matching gzip sizes and [39 hosted browser scenarios](https://github.com/tborkholder/the-observatory/actions/runs/52438533901); all nine development gates satisfied. Physical-device, assistive technology, field performance and production release verification remain open. The historical implementation report follows. [Planning PR #4](https://github.com/tborkholder/the-observatory/pull/4) merged on main at `79a68ab`. Implementation `6e6d3b3`, initial verification `3f4acd9` and reviewed reset fix `4bfd3de` on `feat/task-0.2-star-chart`. This report follows the tested changes. Planning acceptance authorizes development only.

## Objective and decisions

Give visitors an optional home map of the existing project catalog while keeping direct HTML routes, fast travel and the original SVG fallback. Follow [Task 0.2](../tasks/TASK_0.2_INTERACTIVE_STAR_CHART.md) and [ADR 0005](../decisions/0005-canvas-dom-star-chart.md). No new packages, portfolio entries, services, hosting changes or production work.

- `scripts/assets.mjs`, `build.mjs` and `preview.mjs` share the named module and scene paths. The build verifies the homepage entry, imports, data and route targets before replacing output. Preview retains exact loopback paths, noindex and nosniff. Browser tests use 14173 and OS-assigned isolated fixture ports to avoid disturbing ordinary previews.
- `src/observatory/model.mjs` adapts the strict scene projection to the existing validator so field rules stay consistent. IDs drive selection, ASCII order within orbit groups and the first featured default. Only intentional changes push a home query. The case study stays a native link.
- `layout.mjs` measures in CSS pixels using button sizes from `entry.mjs`. A bounded angular search tests the entire label and target against neighboring rectangles, edges and the star. All contiguous pages share the largest capacity found at the current height. If even a single slot fails, layout tries up to 240 additional vertical pixels before retaining the static shell.
- `render.mjs` caches the backdrop and visible seeded textures. The central glow changes subtly while targets remain stationary. `motion.mjs` gates a single animation request chain at at most 30 ambient draws per second. Device scale is capped at 2 and the backing image at two million pixels. The entry module owns lifecycle, controls, text, fallback and focus restoration. No Canvas hit testing.
- `src/pages/shell.mjs` and `src/styles/site.css` retain the hero, featured links, SVG and navigation. The chart uses an inert template until initialization. Two stale chart status sentences in `src/content/site.mjs` and `studies.json` now reflect the optional enhancement. The public registry is unchanged.
- `playwright.config.mjs`, `tests/build.test.mjs`, `tests/chart.test.mjs`, `tests/worlds.mjs`, `tests/browser/catalog.mjs` and `tests/browser/chart.spec.mjs` cover the contract, live interactions and isolated copies. README, architecture and roadmap reflect review status. No substantive deviation from scope.

## PR #6 review correction — A4 and A5

Aurelia identified that the one-world controller hid Reset even when a query could be cleared. The new real-catalog regression failed on the original Chromium build with an enabled but hidden button. In `4bfd3de`, Codex changed `src/observatory/entry.mjs` to recalculate visibility on each update, including history restoration. When the focused button disappears, focus returns to the selected world. Multi-world Reset remains visible and disabled when no change is possible. No visual, model or architecture changes.

The README and `tests/browser/chart.spec.mjs` cover this behavior. The regression verifies bare home, valid, unknown and duplicate values, keyboard activation, preservation of the unrelated parameter and fragment, and Back/Forward across all three engines. Additional Chromium captures showed the focused control wrapping below Pause at 320px and sitting alongside it at 390, 768, 1024 and 1440px. At 200% zoom, viewport and scroll widths both measured 712 CSS pixels. The clean results and gzip totals below include the correction.

## Commands and results

Windows, Node 22.23.2, npm 10.9.8. Commands used the Windows `.cmd` launchers. Browser binaries were installed locally. Baseline `npm ci`, `npm test` (18/18) and `npm run build` passed before implementation. The final run used `git clone --no-local --single-branch` from the feature branch into a fresh temporary directory.

| Clean verification | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| `npm test` | 23 | 0 | 0 |
| `npm run test:browser` Chromium 161.0.8219.4 | 13 | 0 | 0 |
| Firefox 162.0.1 | 13 | 0 | 0 |
| WebKit 27.2 | 13 | 0 | 0 |

`npm ci`, `npm run build` and `npx playwright install chromium firefox webkit` succeeded. Playwright completed 39 tests in 41.0 seconds including all 15 original scenarios. Linux system dependency installation and hosted workflow execution are left to PR CI. `git diff main --check` passed.

## Acceptance evidence

| Gate | Observations |
| --- | --- |
| A1 | Eight routes plus 404. All 19 clean output files matched working SHA-256 hashes via `Get-FileHash`. Rebuild, order, empty catalog, stale output, exact fields, unsafe input, escaping and failure preservation tests passed. Only home has the exact external module. Preview tests verified JS and JSON types and rejected unknown, wrong-case and source paths. |
| A2–A3 | The normal build has only the Observatory. Empty data kept the SVG. Six and twelve isolated synthetic worlds exercised all five groups, repeated seeds, scales 0.5–2, wrapping and the shared page capacity. At 320, 390, 768, 1024 and 1440 CSS pixels browser assertions compared actual drawImage centers with DOM positions to within 1px, checked minimum 44px targets, bounds, separation and reachable pages. |
| A4–A5 | Click, tap, Tab, Enter, Space, focus replacement on resize, wrap, reset, pressed state and native detail return passed. Checked malformed, missing, duplicate and valid world values, unrelated parameters, fragment, no-op selection, refresh and Back/Forward. |
| A6 | Tests counted draws under reduced motion, preference changes, pause, scrolling offscreen, resize and dispatched pagehide/pageshow events. Controlled scheduler tests verified cancellation for each eligibility input including hidden documents and the frame cap. Browser history traversal was real. OS tab hiding and guaranteed bfcache admission were not simulated or asserted. |
| A7 | Script-disabled browsing and injected module or JSON blocking, empty or malformed responses, missing context, failed first draw and a runtime drawing exception all preserved or restored ordinary navigation. Runtime removal returned focus to View projects. |
| A8 | Axe WCAG A/AA rule subsets reported no violations in the three engines on enhanced, blocked-module, synthetic and static routes. This does not certify accessibility. See visual and byte checks below. |
| A9 | Reviewed the diff, scene and generated file set. Output search found no synthetic record markers, commercial game name, direct email links or checked secret markers. Scene contains one public world and no evidence, project links or private records. Fixtures, browser captures and fault injection remain outside the shipped artifact. No private concept material, deployment, DNS or Task 0.3 work. |

## Visual review and budgets

Inspected actual Chromium captures across the five required widths. The side-by-side hero stacks at tablet width. The creator star, mint ring, underline, gold keyboard outline and wrapped labels remained distinct. Six-world captures showed two targets at 320/390, six at 768, four at 1024 and six at 1440 as chart width changed. A temporary Chromium profile at 200% zoom in a 1440px window gave equal viewport and document widths of 712 CSS pixels on real and twelve-world builds. The zoomed keyboard outline and labels remained clear. Local review captures are supplied separately, including explicitly synthetic test views. No screenshots committed.

Measured each generated file with Node `zlib.gzipSync(readFileSync(path)).length` at defaults, summing modules independently. Six modules including the shared validator totaled **8,869 bytes** against 60 KiB. Combined site CSS was **2,173 bytes** against 50 KB. Scene JSON was **430 raw bytes, 302 gzip bytes**. These are file sizes only.

## Defects, limitations and handoff

- **Resolved before handoff.** A narrow synthetic layout initially failed at 288px chart width with a 172px target. Bounded height growth and a compact orbit restored fit. A fractional-scale full-page screenshot probe triggered fallback during a resize. Native-scale captures, actual 200% zoom and matrix resizes passed. Extremely constrained geometry intentionally retains the SVG and index.
- **Review gap, low development risk.** Physical touch devices, assistive technology, OS visibility transitions, exhaustive contrast, layout shift and field performance measurements remain manual or release checks. Panel insertion can move the featured section downward. No production verification or full WCAG claim. No known blocking functional defects at tested dimensions.

Run `npm run build` then `npm run preview`. Visit `/` or `/?world=the-observatory`. Tab from the hero résumé link to the world, try Pause motion when allowed, follow View case study and go Back. Disable scripting and use the featured link. For multiple-world flows run `npm run test:browser`. For the single public world, Previous and Next stay hidden. Open `/?world=the-observatory&tag=one#main` and activate Reset selection. The URL becomes `/?tag=one#main` and Reset disappears. Back restores the query and button. Forward hides it again.

Codex implemented, tested and documented these changes under the owner's instructions. The owner reviews the PR, actual visuals, evidence, content and limitations before accepting the milestone. No merge or publication approval is inferred.
