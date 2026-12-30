# Task 0.4 — Release hardening and verified launch candidate

**Independent review requested from Aurelia. Owner acceptance pending. No launch authorization.** [PR #13](https://github.com/tborkholder/the-observatory/pull/13) targets main from `feat/task-0.4-release-hardening`. Owner accepted 0.3C at `1b31f0e583e033118a989602d3e03a99834f8908`. Confirmed clean, current main after planning PR #12 at `4acae103dcbe72f784f12bf411dfc65c5a32dc17`. The unchanged baseline passed 35 Node tests and 60 browser cases.

## Decision and gates

The objective was to verify the same static bytes across environments while preserving the approved portfolio. Codex implemented and tested the four packages under owner direction. No scope deviations, live operations, new dependencies or CI privilege changes.

| Gate | Result and disposition |
|---|---|
| A1 Scope | Passed. No change to registry, studies, professional data, existing page copy, chart runtime or PDF. |
| A2 HTTP | Passed. Both preview modes and isolated Caddy tested, including errors and deferred PDF in the Node previews. |
| A3 Discovery | Passed locally with exact owner-approved artwork and alt text. LinkedIn automation failed with HTTP 999. Owner previously verified the destination. Live crawler ingestion unexecuted. |
| A4 Quality | Automated checks and local lab passed. Physical devices and actual screen reader checks blocked by unavailable test access. Human review remains open. |
| A5 Candidate | Clean local reproducibility and PR artifact checks recorded below. Main artifact blocked until owner merge. |
| A6 Operations | Isolated Linux rehearsal passed. Host trust, live backup and restore, firewall, TLS, DNS and cutover unexecuted and outside authorization. |
| A7 Governance | Public-safe scope and evidence reviewed. Independent review and owner decision pending. |

**Merge disposition** — suitable for independent review. No outstanding automated regression identified. **Launch disposition** — no-go. Require human accessibility review, owner acceptance, a verified main artifact and [operator preflight](../operations/RELEASE.md) before a separate launch decision. No production readiness or WCAG certification claimed.

## Implementation and evidence

- `8187f9d12e6f4c1e192b750abee2c1e1798181b0` changed `scripts/{artifact,candidate,http,measure,preview,share,smoke}.mjs`, `src/content/share.mjs`, `src/pages/shell.mjs`, `src/styles/site.css`, `public/observatory.png` and `CONTENT_RIGHTS.md`. Tests cover artifact, build, fixture copy, release and the chart, shell and professional browser suites.
- `04249281d5f49c764d8713b70cf50f5deb928a7c` added `scripts/rehearse.mjs`, the three [Caddy examples](../operations/caddy/) and [operator checklist](../operations/RELEASE.md). Updated AGENTS, README, roadmap and review guide. This follow-up adds the report.
- Static previews snapshot the exact inventory on startup. Friendly port handling keeps the requested port or fails. Both modes enforce the [specified CSP](../architecture/RELEASE_HARDENING.md) without exceptions, deny framing, disable unused permissions, restrict referrers, prevent MIME sniffing and send no-store and noindex/nofollow. The normal HTML, canonical origin and robots sitemap are identical across environments. Only error HTML retains a robots block. Production example excludes the PDF and errors from indexing. Loopback and isolation provide access boundaries.
- Ten canonical HTML pages have unique metadata, Open Graph and large-card tags, stable paths, the existing SVG favicon and one shared image. Reviewed original and thumbnail locally before explicit owner approval of this exact 1200 × 630 PNG (215,500 bytes, SHA-256 `8ed5a655c7d6a462ade08466f0e11d49b5fbc6b4665fe9710f514199c1a16161`) and its alt text. Provenance in [content rights](../../CONTENT_RIGHTS.md). No eager PNG or PDF request observed.
- PDF unchanged at 46,934 bytes, SHA-256 `ed4268bea1cce4c53a4899d6498daf25ec2257599c565e27d31b39c4a7ce8eae`. pypdf extracted one page and 2,730 characters in expected section order from identity through credentials, with HTTPS annotations for the intended portfolio, LinkedIn and repository. Native keyboard and emulated touch downloads matched in all three engines without JS. Untagged PDF remains a limitation. HTML résumé provides the professional overview. Recheck the intended domain after approved cutover.

## Checks executed

Windows, Node 22.23.2 and npm 10.9.8, clean clone at `0424928`.

| Command or check | Result |
|---|---|
| `npm.cmd ci`, `npm.cmd audit`, `npm.cmd ls --all` | Passed. Zero reported vulnerabilities. Only dev tooling for Playwright 1.66.1 and axe 4.14.1. No runtime packages. |
| `npm.cmd test` | 40 passed, 0 failed, 0 skipped. Includes busy/invalid/free ports, missing build, verified refusal, both modes with and without PDF, exact MIME/headers, bytes and budgets. |
| `npm.cmd run build` and `npm.cmd run review:pack` twice | 24 files identical across checkouts and builds, 23 with deferred PDF. Same local manifest `317d51e9e8cde1a78cd2f5c387d84f11d71204f4da57393cef9c71e9e84e686e`. |
| `npx.cmd playwright install chromium firefox webkit` and `npm.cmd run test:browser` | 66 passed in 48.0 s, 22 per engine, 0 failed, 0 skipped. |
| `Expand-Review.ps1`, `npm.cmd run review:verify` and verified preview | Passed. Rejected duplicate PNG/PDF, extra asset, traversal, absolute and link ZIP entries. Tampered media rejected even with recomputed manifest and digest. |
| `git diff main --check` and inspection | Passed. CI remains contents-read only, checkout and setup and upload actions pinned by commit, credentials not persisted. No deployment job. |

Checked all routes plus 404, no-JS and enhanced paths, landmarks, labels, status text, axe A/AA rules, query-free canonicals, keyboard navigation, touch emulation, Back/Forward, focus restoration, reset, motion preferences, visibility and failure fallback. Retained isolated 0/1/6/12-world scenarios and long labels. Reflow passed at 320, 390, 720, 768, 1024 and 1440 CSS px. All 11 pages fit at actual Chromium tab zoom 200% (1424 to 712 CSS px, device ratio 1 to 2). Reviewed private screenshots at 1440/390/320. Tab probes checked 167/166/166 stops for visible outline and unobscured center. Smallest navigation targets now meet 44 px. Sampled focus and body token contrast against `#103159` was 9.79 and 8.30 to 1 respectively.

Reviewed working changes and all 24 static outputs. Redacted pattern and inventory check of `git rev-list --objects --all` via `git cat-file --batch` through `0424928` covered 40 reachable commits and 208 distinct blobs. Checked file types, messages, text for credentials, contacts, private paths, commercial or employer material and fixtures. Address-like matches were service notation and test values. Employer references were approved descriptions, source links or planning. No unauthorized assets or fixtures found in dist. The two binaries matched approvals. This is bounded to accessible history and pattern coverage. Direct GETs returned 200 for 29 GitHub destinations. LinkedIn's 999 does not establish availability.

## Performance

`node scripts/measure.mjs 4186` against local uncompressed preview. Chromium 161.0.8219.4, five fresh cache-disabled contexts, 390 × 844, 4× CPU throttle, 100 ms latency, 200,000 B/s down and 93,750 B/s up. Tapped Next twice, Previous and Reset. Median load event 920.6 ms (744.8–953.6). LCP 616 ms (604–652), CLS upper bound 0 in every run. Worst interaction Event Timing duration per run had median 128 ms (128–136). These lab observations meet the numerical targets. Event Timing is a proxy for the short interaction sequence. Field INP and field Core Web Vitals remain unmeasured.

Built bytes raw / gzip (Node `gzipSync` per file). First-load JS 23,612 / 8,869, unchanged and below both 60 KiB and 150 KB limits. CSS 9,007 / 2,829, up 51 / 9 bytes for navigation sizing and below 50 KB. Scene unchanged at 1,476 / 664.

| File or route | Raw / gzip bytes |
|---|---|
| validate-registry, entry, layout | 5249 / 1925, 7215 / 2373, 2666 / 1094 |
| model, motion, render | 2530 / 1053, 666 / 322, 5286 / 2102 |
| Home, Projects, AI Engineering | 5433 / 1707, 3498 / 1183, 4180 / 1431 |
| Observatory, Galaxy, Dashboard | 7589 / 2602, 9980 / 2851, 6599 / 2282 |
| About, Résumé, Contact | 4811 / 1703, 4704 / 1723, 3148 / 1061 |
| Behind the Build, 404 | 7616 / 2559, 1230 / 595 |
| planet.svg, robots.txt, sitemap.xml | 2710 / 917, 70 / 86, 737 / 236 |
| Share PNG, résumé PDF | 215500 / 213860, 46934 / 43184 |

## Rehearsal and failures resolved

`node scripts/rehearse.mjs <verified-folder> <tested-sha> <manifest-sha256>` ran unprivileged on disposable Ubuntu 24.04 WSL storage with Node 22.24.0 and Caddy 2.11.9 (official linux-amd64 archive SHA-256 `5b8cb7faf8726a2028ad96a66e54e6e81e8f361bc6175e5d22bbd997cc5177fb`). Validated adaptation and checked actual private and simulated production response policies with admin and TLS disabled, loopback only. Parsed the real production example without starting it. Checked decoded GET hashes, HEAD, headers, 308 redirects preserving queries, direct PDF, host mismatch, no listings, malformed/unknown paths, real 404 and 405 for mutations.

A synthetic A and exact packaged B passed quarantine, verification before and after read-only freeze, same-filesystem symlink rename, first-failure withdrawal, rejected missing/extra/corrupt/hard-linked/symlink files and wrong digest, deliberate B smoke failure with A restored, successful B, restart, disposable backup restoration and return to B. The Windows pointer test is separate. No live restore or service-account test performed.

Initial failures identified Caddy XML MIME, Host handling, trailing slash and index alias behavior and a PDF cache override. Explicit matchers fixed these. An early pending test loaded the active checkout's verifier and failed once. It now loads its own isolated checkout. Two narrow nav targets were widened. All retested successfully.

## CI provenance

[PR run 52637332871](https://github.com/tborkholder/the-observatory/actions/runs/52637332871) passed 40 Node tests and 66 browser scenarios. [Artifact 18194745745](https://github.com/tborkholder/the-observatory/actions/runs/52637332871/artifacts/18194745745) has 14-day retention and expires 2027-01-12T23:33:21Z.

- Artifact name `observatory-861b4a953e254cafc077427e8905c014ca433492`
- Tested merge `861b4a953e254cafc077427e8905c014ca433492`
- Manifest SHA-256 `47faff936daafdf47a47d411b7ed67003a23c50e40c9b0643ccb4a686f0a0bc0`
- ZIP SHA-256 `bf3494aa30f1adb531458bbd1e6f1fa33c3d0104893f612f6eac248b2ba9eb36`

Verified the downloaded ZIP and manifest against the exact test merge in a clean checkout without rebuilding. All 24 files matched the local build through the verified preview. Checked headers, seven 404s, all five professional paths and an actual Chromium download with JavaScript disabled. Repeated the Linux rollback rehearsal on that extracted candidate. Verified gzip decoding against the frozen résumé HTML and independently downloaded the exact PDF with JavaScript disabled through loopback Caddy in Chromium 161.0.8219.4, Firefox 162.0.1 and WebKit 27.2. All three also selected Galaxy Engine on the enhanced home route.

This run covers the implementation at PR head `04249281d5f49c764d8713b70cf50f5deb928a7c` before the report commit. PR #13 records the subsequent final run and separate artifact identity. Preserve approved release evidence privately before expiry. Do not promote PR artifacts.

**Owner review** — run `npm.cmd ci`, `npm.cmd run build` and `npm.cmd run preview -- 0`, then open the printed loopback URL. Use the [verified preview guide](../operations/REVIEW_PREVIEW.md) for an exact CI snapshot. Complete the [human checklist](../operations/RELEASE.md#human-review) before the launch decision. No Task 1.0 work or owner merge performed.

## Post-merge independent review and refinement disposition

The owner confirmed [PR #13](https://github.com/tborkholder/the-observatory/pull/13) merged at `0ddadf6f6a51491dceb95c8da52e2ca2bf83c5e4`. [Main run 52639649663](https://github.com/tborkholder/the-observatory/actions/runs/52639649663) passed 40 Node and 66 browser checks; [main artifact 18195265741](https://github.com/tborkholder/the-observatory/actions/runs/52639649663/artifacts/18195265741) has manifest SHA-256 `8b724c32c829277b7db83e3cd27abdf498a2ae19ad7710bbda18a46be498d10a` and ZIP SHA-256 `a530157ae32a433ce4c5cead711e0a8a3b5662d09cfc011af0894b536ed592ff`. Independent review verified all 97 source blobs, reran all 40 Node tests, rebuilt and reproduced the 24-file manifest, downloaded and compared the actual main ZIP (all files identical), verified both approved binaries and independently passed the HTTP smoke against the main artifact. Hosted browser logs and Codex's isolated Caddy rehearsal were reviewed; those suites were not independently rerun. No issue warrants reverting the merge. The reviewer noted a small Caddy 405 Allow-header parity check for follow-up.

The owner observed that ambient motion was not noticeable in local preview and the brand mark/name could separate and underline on hover. The owner approved a focused final refinement direction: coherent responsive brand, visible restrained solar/stellar/surface/selection motion with stationary targets and preserved accessibility. [Task 0.4A](../tasks/TASK_0.4A_FINAL_VISUAL_REFINEMENTS.md) records implementation and visual/verification gates. This is a pre-launch check, not a claim that 0.4 automation failed or that the user's specific browser setting is known. No launch approval, no 1.0 host preflight, no DNS change. The prior main artifact is superseded for launch only after 0.4A acceptance and verified new main candidate. Manual accessibility, physical devices, trusted host, current off-host backup/restore and explicit launch approval remain pending.
