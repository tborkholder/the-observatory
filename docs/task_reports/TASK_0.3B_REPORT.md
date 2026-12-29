# Task 0.3B — Initial worlds and evidence

**Owner review pending.** The owner confirmed that PR #9 merged with passing checks, accepted 0.3A and chose local preview. Before publication, the owner approved the exact copy, firsthand claims, attribution, links, IDs, slugs, featured flags and visual settings, including clearance of the non-confidential Customer Dashboard text. That approval covers publication of this content. Task 0.3B implementation acceptance remains open.

[PR #10](https://github.com/tborkholder/the-observatory/pull/10) · `feat/task-0.3b-initial-worlds` · clean updated main `84338e5336d7278a3e7f2b9609a6a47542b66eff`.

## Objective and changes

Make three projects independently understandable from permanent HTML routes, with optional chart navigation. Travis Borkholder supplied and approved the content. Codex implemented the shared presentation and tests, checked the evidence and prepared this report.

- `c935f5b` updated `src/content/{registry.json,studies.json,site.mjs}` and added `publicCopy.json` alongside them. Compared all records, studies, labels and merged destinations to the approved objects. All three are featured. The original Observatory route stays stable. Galaxy Engine and Customer Dashboard Platform use `/projects/galaxy-engine/` and `/projects/customer-dashboard/`. Planet size is decorative.
- `src/pages/shell.mjs` and `src/styles/site.css` share the five-section narrative, tags, disclosure and evidence list across projects. Evidence includes the basis, date or revision and a claim-specific accessible link where available. Dashboard has no source or demo actions. Behind the Build keeps its prior links. The AI collection gives the integrated category precedence over the exact assisted tag. Only Observatory and Galaxy Engine qualify as assisted. Integrated remains empty.
- `tests/{build,content}.test.mjs` and `tests/browser/{chart,shell}.spec.mjs` cover the real catalog and isolated fixtures. No schema, chart runtime, dependency, CI or hosting changes.
- `ce3634f` updated `AGENTS.md`, `README.md`, `docs/milestones/ROADMAP.md` and `docs/task_reports/TASK_0.3A_REPORT.md`. This follow-up adds `docs/task_reports/TASK_0.3B_REPORT.md`.

## Evidence and limits

- **The Observatory** remains in development. [0.3A workflow logs](https://github.com/tborkholder/the-observatory/actions/runs/52481237482) confirmed 27 Node and 39 browser passes, packaging and upload for tested merge `8db7e6528c404f8c2f5438da8e0981648edae2f8`. Those figures belong to that historical run.
- **Galaxy Engine** is attributed to SYSCON International per owner confirmation. Inspected the [pinned tree](https://github.com/SYSCON-International/galaxy_engine/tree/e4cef76e67b789316c14be0dc8a72215fe9ce831), MIT license and `pyproject.toml` version 0.0.15. The license line alone does not name the company. Counted 30 registrations, 46 runtime JS files outside tests, 88 test files plus 10 supporting JS files, and 45 HTML partials. Checked form association, state binding and the [AI co-author trailer](https://github.com/SYSCON-International/galaxy_engine/commit/83b5dc604e1c59a8117fed75174d57ff657f18f3). No Galaxy test execution, package publication check or external code import.
- **Customer Dashboard Platform** describes historical employer work at SYSCON International. Typical configured delivery in one day or less versus days or longer, approximately eight developers and at least two years in production are firsthand recollections. No controlled benchmark, inferred savings, AI role or current availability claimed. Released status refers to the project history.
- Live retrieval yielded HTTP 200 for 19 GitHub destinations without redirects. LinkedIn returned HTTP 999. The existing profile remains unchanged and its availability unverified.

## Verification on Windows

Clean clone of `ce3634fbb8d778e9acfb8dd84a4ee3539f661591` with Node 22.23.2 and npm 10.9.8. Working tree stayed clean.

| Check | Result |
|---|---|
| `npm.cmd ci` | 5 packages installed, 0 reported vulnerabilities |
| `npm.cmd test` | 30 passed, 0 failed, 0 skipped |
| `npm.cmd run build` | 10 routes plus 404. All 21 files matched the working build by SHA-256 |
| `npx.cmd playwright install chromium firefox webkit` and `npm.cmd run test:browser` | 48 passed in 35.1 s. Chromium, Firefox and WebKit each passed 16 with 0 failures and 0 skips |
| `npm.cmd run review:pack`, `Expand-Review.ps1` and `npm.cmd run review:verify` | 21 verified files. Matching local manifest `da724ea07da34fe804bd7419d6ba5c5a6539091637b107287b08627ba01bf01c`. Rejected traversal, absolute, duplicate, extra and symlink entries |
| `git diff main --check` and file inspection | Clean. Static output contains 11 HTML files, sitemap, SVG, CSS, six browser modules and scene JSON. No fixtures, source packets, private files, logs or captures |

The initial browser run had three timeouts in the new AI link test. It now checks exact visible titles and clicks by canonical href. The working rerun and clean run both passed. Coverage includes registry joins, reordered and empty collections, escaping, category overlap, metadata, sitemap, noindex, negative routes, no-JS navigation, evidence and absent actions. Exercised all three real selections at 320, 390, 768, 1024 and 1440 px with layout and focus checks, plus isolated 0/1/6/12 catalogs, long labels, reset, touch, keyboard, history, reduced motion, failure recovery and axe. No detected clipping, overlap, lost selection or axe violations. Automated checks do not certify accessibility.

Measured built bytes with Node `gzipSync` per file, summing the six modules. JS 23,612 raw / 8,869 gzip, CSS 7,997 / 2,608 and scene 1,476 / 664. Within 60 KiB chart, 150 KB first-load JS and 50 KB CSS targets.

## Review

[PR run 52494719160](https://github.com/tborkholder/the-observatory/actions/runs/52494719160) passed 30 Node tests and 48 browser cases. [Artifact 18133811139](https://github.com/tborkholder/the-observatory/actions/runs/52494719160/artifacts/18133811139) has 14-day retention (expires 2027-01-12T09:51:58Z).

- Tested merge `633b3d29e47aa552aa65f48cebdf177561edd33a`
- Manifest SHA-256 `05270fe67ce0c36ba2916625129646bc8b923db794b5e16f91918a90f9596aea`
- ZIP SHA-256 `68b4c4917efe0912d092598d0a535abefb540b738dc7379426f3efe1ac3931a8`

Verified the downloaded ZIP digest and extracted against the exact test merge without rebuilding. All 21 served files matched the local build, with noindex and four expected 404 responses. This evidence covers the implementation before the report commit. See PR #10 for the final run and its own manifest.

For local review run `npm.cmd ci`, `npm.cmd run build` and `npm.cmd run preview -- 4183`, then open [the preview](http://127.0.0.1:4183/). Checked the real home, Projects, AI Engineering and all three studies at 1440 and 390 px. Full-page captures and individual mobile selections remain local. Desktop shows all three planets. At 390 px use Next to reach the Dashboard group.

No scope deviations. Legacy simulator, Yesterday After Dark, Hoot & Co., AI Development Orchestrator, Intelligent Dashboard Builder and Galaxy Component Lab remain excluded pending separate planning and approval. No Task 0.3C work, staging, merge, deployment or infrastructure operations. Owner review and the external profile check remain open.
