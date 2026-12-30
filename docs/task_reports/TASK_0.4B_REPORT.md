# Task 0.4B — The Observatory, from FTP to AI

**Decision pending.** Travis approved the visual direction and authorized a review candidate. Aurelia reviewed the first implementation and its verified artifact. These corrections await re-review and owner acceptance of the wording and visuals. Merge and production authorization remain outstanding.

Codex implemented the [scope](../tasks/TASK_0.4B_OBSERVATORY_TIME_MACHINE.md), reviewed rendered captures and ran the checks below. Branch `feat/task-0.4b-observatory-time-machine` started at refreshed main `650a3f544406c111c7ef0fc97480dd4c9b261d9f` (merged PR #15). Original local implementation `34a57dfaf59aaf04ce5ada6e0f0dd9f89a9f0104`. The PR carries the report-inclusive head and final hosted provenance separately because adding this report changes the checkout hash.

## Independent review corrections · PR #16

Starting head `bd652945a47e869992d3a1d2ec36e14a51373b54`, refined implementation `43d1e418f76d620a09e0fade860158ece6ac9ff5`. The [original run](https://github.com/tborkholder/the-observatory/actions/runs/52703735752) and artifact 18221173660 identify the reviewed baseline only. The [PR verification record](https://github.com/tborkholder/the-observatory/pull/16) identifies the new report-inclusive head, run, tested checkout, artifact and both digests.

### Dialog, history and fallback investigation

- Reproduced in Chromium, Firefox and WebKit. From Home, open Time Machine, type `dev`, press Enter, go Back and press Escape. Before correction, the inspector stayed open after Back with a 338 × 222 snapshot alongside a new explanation for a canvas now 615 pixels wide. After Escape the active element was the disappearing Close button. Now the dialogs close before their controls change, focus moves to Time Machine or the active era if the field disappears, and the Dev layer captures explanation and measurements together on open.
- Ran 24 cycles per engine before and after the change, alternating active and paused motion, six widths, era history, Back/Forward, inspector, project dialog, Escape and pagehide/pageshow. No lost chart in those ordinary cycles. In a separate tight loop WebKit lost the chart on selection 101 when `pushState` threw. This reproduces one failure path. The cause of the reviewer’s single observation remains unknown.
- `src/observatory/time.mjs` and `entry.mjs` handle history SecurityError separately from drawing failures. The displayed selection or era can temporarily lead the address while writes are throttled. A successful write synchronizes it, and genuine history traversal discards that transient state. All three engines completed 139 rapid activations after the fix. Forced history rejection, failed rendering, invalid scene, missing APIs and native focus recovery are covered separately.
- One additional WebKit stress run emitted an undelivered ResizeObserver notification without losing the chart. It did not recur in 24 instrumented follow-up cycles or a separate 96-resize probe. No exception suppression or change to legitimate fallback behavior.

### Composition and editorial changes

`layout.mjs` and `entry.mjs` reserve measured space for the planet, selection and rings before placing labels. At 648 CSS px of stage width the Dashboard radius grows from 31.98 to 46.37 px (+45%). The phone treatment scales more conservatively. Adjusted placement at 320 and 1024 to avoid unnecessary paging. Previous and Next appear when the chart spans multiple pages. Reset appears when selection or a query can be reset. Keyboard focus transfers when controls vanish. Updated README and [design notes](../architecture/TIME_MACHINE.md).

Reviewed private desktop and phone captures of standard home and all five eras, including active and paused chart states, reset, dialog and restored focus. Chromium showed all three worlds at 320, 390, 768, 829, 1024 and 1440. Verified 200% Chromium tab zoom, 712 CSS px from 1424, on all ten routes, 404 and the five era URLs without horizontal overflow or brand separation.

`src/content/work.mjs` shortens the Dashboard lead while preserving the exact firsthand comparison, limitations and full case study. `site.mjs`, `shell.mjs` and `site.css` distinguish PR #15 for ambient motion and PR #16 for orbit lights on Today. No registry, source evidence, binary, policy, dependency or workflow change.

### Verification of corrections

- Clean clone, Windows Node 22.23.2 and npm 10.9.8. `npm.cmd ci`, `npx.cmd playwright install chromium firefox webkit`, `npm.cmd test` **47/47**, `npm.cmd run build` and `npm.cmd run test:browser` **114/114** (38 per engine) passed. Zero final failures or skips. The first expanded browser run passed 113/114. Chromium measured paging controls after they had disappeared during resize. The test now checks visibility and dimensions in the same evaluation and verifies paging against the actual visible world count. Updated `tests/chart.test.mjs` and `tests/browser/chart.spec.mjs` retain traversal through visible buttons or paging as appropriate.
- Two clean builds and `npm.cmd run review:pack` / `npm.cmd run review:verify -- <folder> <manifest-sha256>` verified the same 25 files, local manifest `0fe6214d270dbc4ffcbcdde1b5875761e9ff1e820be61af5ed1eb18d0d863e08`. Clean output matched the working build. Both preview modes, busy-port checks, deferred résumé fixture and pinned hashes passed. Isolated `node scripts/rehearse.mjs <folder> <tested-sha> <manifest-sha256>` with the same pinned Linux tools passed both header policies, withdrawal, induced failure, rollback, restart and restore.
- `node scripts/measure.mjs 4193` used the five-run mobile settings below. Since the three worlds fit, the harness now taps worlds two, three and two, dismisses each summary and resets. The added interactions limit direct comparison. Median LCP **828 ms** (816–832), CLS **0** throughout, worst interaction proxy **88 ms** (80–104). Seven JS modules 39,273 / 14,396 raw/gzip bytes, CSS 24,290 / 6,926 and scene 1,476 / 664. All within budget. At 1440 × 900 the active chart drew 109 times in 5.014 s and the six-world fixture 111 times in 5.000 s. Mean JS submission times 0.150 / 0.189 ms, p95 0.2 / 0.3 ms. No field metric claim.

## Original implementation

- `src/pages/shell.mjs`, `src/styles/site.css`, `src/content/work.mjs` and `site.mjs` put professional identity and direct actions first. Explore projects moves focus to the static work section. All projects still opens the full index. The header keeps the brand as Home, with résumé in the hero and the inner-page header. ID priority is independent of registry order. Missing and unfeatured entries are ignored. Unknown featured IDs follow in deterministic order.
- The editor is a synthetic illustration. Native components get a diagram. Observatory reuses the original planet. The Dashboard outcome comes from the registry with the exact approximate firsthand qualification and no calculated uplift.
- `src/observatory/{model,layout,render,entry}.mjs` separate presentation from the validated scene. Four orbit lights share the existing bounded clock. The three-world treatment has a measured collision check before using the general solver. World activation opens a native summary with explicit dismissal, Escape and focus return. The initial selection, Previous, Next, reset and URL restoration do not open it. Dev layer takes a snapshot on demand.
- `src/observatory/time.mjs` adds five allowlisted URL presentations with scoped styling, short reflections, Back/Forward and a constrained prompt. Standard home is distinct from timeline Today. No storage, archive runtime, backend or second scheduler. Scene failure leaves the timeline usable. The static HTML remains independent.
- `scripts/assets.mjs` adds exactly `observatory/time.mjs` to the shared module and artifact allowlist. `scripts/candidate.mjs` recognizes the homepage work fragment. `scripts/measure.mjs` waits for the selected button instead of the previously visible panel. Build, content, chart and browser tests cover the revised contract. See the [design note](../architecture/TIME_MACHINE.md), revised chart references, roadmap, README, rights and operator notes.
- No changes to project records, individual studies, professional pages’ authored content, résumé, sharing image, production configuration, dependencies, CSP, CI permissions, canonical paths or sitemap. No historical material was retrieved or processed.

## Proposed wording and review

Review the supplied JavaScript, Python, Django and AI introduction, project problem/decision summaries, collaboration and history invitations, and the five present-day reflections and technical explanations. These include FTP and a free subdomain, Flash MX and MySpace, small-screen prioritization, reusable Django interfaces and fixed targets during AI-assisted implementation. They describe the design exercise and personal perspective. The projects are current. No reconstructed artifact is offered as historical evidence.

Inspected private desktop and phone captures of all six states, summaries, Dev layer, terminal help and paired motion frames. Retained a short private walkthrough. No captures, private brief or synthetic catalog in the review package. Tightened the toolbar after the first desktop version pushed the first project below the fold. The Dashboard title now ends around y=858 at 1440 × 900. Adjusted desktop heading wraps, the narrow prompt button and pixel-era planet colors. At 390 × 844 identity, both actions, the star and planets are visible.

## Original checks and fixes

- Passed `npm.cmd ci` (zero reported vulnerabilities), `npx.cmd playwright install chromium firefox webkit`, `npm.cmd test` **46/46**, `npm.cmd run build` and `npm.cmd run test:browser` **105/105**, 35 per engine. Windows, Node 22.23.2 and npm 10.9.8. Repeated in a clean local clone. No final local failures, skips or blocked automated checks.
- Retained the 42 Node and 81 browser baseline scenarios. Updated old assertions for title and study links, the work fragment before the index, and explicit activation and dismissal instead of the persistent panel. Added pure ordering, orbit, era and command tests. Browser coverage includes hostile input, native activation, all era changes, history and refresh, repeat-switch scheduler count, live system preference, pause, fallback, focus, deep links, native downloads and isolated 0/1/6/12-world catalogs including a long title across eras. Controlled canvas samples check light travel, seeded layers and frozen frames. Foreground motion continues under a stationary pointer.
- Exercised 320, 390, 768, 829, 1024 and 1440 CSS px, document bounds, label separation, target alignment and touch sizes. Axe scans covered the five looks and both open dialogs. Chromium tab zoom at 200% yielded 712 CSS px from 1424 with aligned brand children and no horizontal document overflow on ten canonical routes, 404 and five era URLs.
- Interim failures resolved. WebKit skipped a new link until it followed the existing explicit tab-index convention. A second navigation landmark in hidden markup became a labeled button group. Axe caught the light era’s low-contrast system notice. Enter could activate Close after opening Dev layer from the prompt. Explicit key handling and notice color fixed both. All 18 focused checks passed on rerun.
- Clean build output matched the working build byte for byte. Repeated `npm.cmd run review:pack` and `npm.cmd run review:verify -- <folder> <manifest-sha256>` produced and verified 25 files with identical local manifest `d0c37f8e895cedb97b2c5ae7e09edccd6d49a5ee3fba7383f75392408a683bd1`. The deferred résumé fixture verified 24. Both preview modes passed busy-port, byte, method, cache, MIME, noindex and security checks. Verified preview matched the ordinary build.
- Passed `node scripts/rehearse.mjs <verified-folder> <tested-sha> <manifest-sha256>` on Ubuntu 24.04 under WSL with checksum-verified Node 22.24.0 and Caddy 2.11.9. Temporary loopback only. Checked both header policies, rejection, initial withdrawal, induced failure, rollback, restart and backup restore.
- Approved PDF 46,934 bytes, SHA-256 `ed4268bea1cce4c53a4899d6498daf25ec2257599c565e27d31b39c4a7ce8eae`. PNG 215,500 bytes, SHA-256 `8ed5a655c7d6a462ade08466f0e11d49b5fbc6b4665fe9710f514199c1a16161`.

## Original lab measurements

`node scripts/measure.mjs 4192` on local Chromium 161.0.8219.4. Five fresh contexts, 390 × 844, cache disabled, 4× CPU, 100 ms latency, 200,000 B/s down and 93,750 B/s up. Normal motion with Next twice, Previous and Reset.

| Metric | 0.4A | 0.4B |
|---|---:|---:|
| All browser JS, raw / gzip bytes | 26,338 / 9,703 | 37,499 / 13,771 |
| CSS, raw / gzip bytes | 9,255 / 2,872 | 24,226 / 6,913 |
| Scene, raw / gzip bytes | 1,476 / 664 | 1,476 / 664 |
| Median LCP | 576 ms | 804 ms (784–820) |
| CLS upper bound | 0 | 0 in all five |
| Median worst interaction proxy | 112 ms | 64 ms (64–72) |

JS includes all seven modules. Within 60 KiB chart, 150 KB initial JS and 50 KB CSS gzip budgets. LCP increased by 228 ms but stayed below 2.5 s. The first pass showed 0.022 CLS. A delayed scene isolated movement of Selected work. Reserving chart height and deferring fallback diagnostics removed the measured shift.

At 1440 × 900 after warmup, instrumented animation callbacks drawing the connected canvas. Real and six-world scenes each drew 112 frames over 5.003 s, about 22.4 draws/s versus 110 and 112 frames previously. Mean JS times were 0.168 and 0.163 ms versus 0.173 and 0.184 ms previously. Current p95 was 0.3 and 0.2 ms. This samples submission cost, excluding GPU completion. Event Timing is a short lab proxy. Field INP remains unmeasured.

## Human checklist and remaining gates

Run `npm.cmd ci` if needed, `npm.cmd test`, `npm.cmd run build` and `npm.cmd run preview -- 0`. Use the printed loopback origin.

1. Check the professional opening, work order, attribution and firsthand qualification. Follow résumé, Contact and case studies with scripts disabled.
2. Try `/?era=1990s`, `2000s`, `2010s`, `2020s` and `Today` using the same key. Try `help`, `dev`, Back, Forward, reload and Close. Check story accuracy and comfort.
3. Inspect motion and stationary states, keyboard focus, summary dismissal and Dev layer. Repeat on physical phones and with assistive technology.

**Unavailable or unexecuted** — Physical devices, human screen-reader review, real-world performance, re-review of the corrections, final owner acceptance and a future post-merge artifact check. No production action, infrastructure change or Task 1.0 work. No known scope deviation.
