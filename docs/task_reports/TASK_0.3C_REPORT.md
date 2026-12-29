# Task 0.3C — Professional pages and public résumé

**Owner acceptance of the implementation and milestone is pending.** The owner confirmed that [PR #10](https://github.com/tborkholder/the-observatory/pull/10) merged with passing checks and accepted Task 0.3B. The owner approved the exact 0.3C public wording, links, design, professional facts, document metadata, privacy and publication rights before the public commit. The owner also confirmed that LinkedIn works as the intended contact channel.

[PR #11](https://github.com/tborkholder/the-observatory/pull/11) · `feat/task-0.3c-professional-pages` · clean updated main `1f251f8f3c2e325e538736daf1e3b7873c17bba2`.

## Objective and scope

Make professional experience, contact, the résumé and engineering process accessible directly from static HTML. Travis Borkholder supplied and approved the public material. Codex implemented the changes, ran verification and prepared this report. Professional and educational facts rely on owner review.

- `0262d2d72682626c214319e1e96754c9ba0575e0` added `src/content/professional.json` and `resume.mjs`, updated `site.mjs` and added `src/contracts/validate-pages.mjs`. The exact structured copy and merged destination list matched the approved values. One template in `src/pages/shell.mjs` and rules in `src/styles/site.css` pair headings with readable content at wide widths and preserve reading order on mobile. The download and size hint stay together. AI Engineering gains one link after the existing collections.
- `scripts/resume.mjs`, `candidate.mjs`, `artifact.mjs` and `preview.mjs` handle a single reviewed binary. The build validates paths, file type, link count, signature, length and hash before replacing output. A null approval requires removal of the reserved file and renders pending copy while keeping the HTML overview. Verification pins the PDF separately from the manifest. No generic PDF mapping, script, embed or prefetch.
- Tests changed in `tests/{artifact,build,content,professional}.test.mjs`, `tests/fixture-site.mjs` and `tests/browser/{catalog,professional.spec}.mjs`. Synthetic catalogs remove real story references only in temporary page copies. Production links must resolve against the real generated routes or reviewed external URLs.
- `903bd236d78dc4f4fc71d158f7fbd460ee1093e4` updated `AGENTS.md`, `README.md`, `CONTENT_RIGHTS.md`, architecture, roadmap, preview guide, content specification, 0.3 and 0.3C briefs and 0.3B report. This follow-up adds `docs/task_reports/TASK_0.3C_REPORT.md`.

## Document and destinations

Travis supplied the approved public résumé and retains rights outside the MIT software license. The sole binary `public/resume/travis-borkholder-resume.pdf` is unchanged at 46,934 bytes, SHA-256 `ed4268bea1cce4c53a4899d6498daf25ec2257599c565e27d31b39c4a7ce8eae`. The download uses `/resume/travis-borkholder-resume.pdf` and suggests `Travis_Borkholder_Resume.pdf`.

Poppler rendering and pdfinfo plus pypdf inspection showed one US Letter page with selectable text, reviewed metadata and three HTTPS annotations for the portfolio, LinkedIn and the Observatory repository. No forms, attachments, JavaScript, open action, encryption or unapproved private contact data found. The PDF is untagged. The HTML overview remains readable without a PDF viewer. Manual accessibility assessment remains open.

All 29 reviewed GitHub destinations returned HTTP 200 on direct retrieval. LinkedIn returned HTTP 999 to automation. The owner independently confirmed usability. The historical 0.3B evidence refers to [run 52495253693](https://github.com/tborkholder/the-observatory/actions/runs/52495253693) at tested merge `18a16b0`. Verify the portfolio hyperlink after authorized production cutover.

## Verification

Clean Windows clone at `903bd23`, Node 22.23.2 and npm 10.9.8. No working tree changes after verification.

| Command or check | Actual result |
|---|---|
| `npm.cmd ci` | 5 packages installed, 0 reported vulnerabilities |
| `npm.cmd test` | 35 passed, 0 failed, 0 skipped |
| `npm.cmd run build` | 10 HTML routes plus 404, 22 files byte-identical across checkouts. Pending fixture produced 21 files |
| `npx.cmd playwright install chromium firefox webkit` and `npm.cmd run test:browser` | 60 passed in 45.1 s. Chromium, Firefox and WebKit each passed 20, with 0 failed and 0 skipped |
| `npm.cmd run review:pack`, `Expand-Review.ps1`, `npm.cmd run review:verify` | All 22 files verified. Repeated local manifest SHA-256 `362d0f322735c748ed03532f000dbbe0c382b822687165f5cc51e39f99d9d88f` |
| `git diff main --check`, public file inventory and output scan | Clean. No private documents, credentials, logs, captures or fixture worlds in the candidate |

- Exercised invalid content and destinations, missing, changed, oversized, linked and non-regular sources, pending approval, preservation of good output, duplicate or unexpected archive entries and a substituted PDF with a recomputed manifest. ZIP checks also rejected absolute and traversal names and linked entries.
- All engines downloaded the exact bytes by keyboard and mobile touch with JavaScript disabled. Verified accessible name and description, suggested filename, ordinary navigation and no automatic external or PDF requests. Both preview modes served `application/pdf` without charset, correct length, noindex, nosniff and no-store. Unknown PDFs and source paths returned 404.
- Checked 320, 390, 768, 1024 and 1440 CSS pixels plus 720 for reflow equivalent to halving a 1440 px viewport. Keyboard focus, touch, reduced motion, fallback, chart fixtures, metadata, sitemap and axe checks passed. Automated headless checks do not cover physical devices, manual zoom, screen readers or accessibility certification. Local desktop and mobile captures of all five pages were reviewed and kept outside Git.
- Raw / gzip bytes from `gzipSync` on each built file, summed for six JS modules, were JS 23,612 / 8,869, CSS 8,956 / 2,820 and scene JSON 1,476 / 664. Within 60 KiB chart, 150 KB first-load JS and 50 KB CSS budgets. The PDF transfers only on request.

## Review artifact

[PR run 52606455264](https://github.com/tborkholder/the-observatory/actions/runs/52606455264) passed 35 Node tests and 60 browser scenarios. [Artifact 18182175015](https://github.com/tborkholder/the-observatory/actions/runs/52606455264/artifacts/18182175015) has 14-day retention and expires 2027-01-12T20:26:00Z.

- Artifact name `observatory-7eead2d3b822f8b95da4327dca897f0b51709068`
- Tested merge `7eead2d3b822f8b95da4327dca897f0b51709068`
- Manifest SHA-256 `f1c8a970c9256cfe12391024f484c14f14221dd8abe84159fec7f64738d8a060`
- ZIP SHA-256 `682996b793beb0eae0e670240e6521754efb6a7fda3b855698b02d39a0cf6f72`

Verified the downloaded ZIP and manifest against the exact test merge in a clean checkout without rebuilding. All 22 files matched the local build through the verified preview. Checked headers, seven 404s, all five professional paths and an actual Chromium download with JavaScript disabled. This run covers the implementation before the report commit. PR #11 records the final run and digest.

For local review run `npm.cmd ci`, `npm.cmd run build` and `npm.cmd run preview -- 4184`. Open [Résumé](http://127.0.0.1:4184/resume/), download and compare SHA-256. For snapshot review follow the [preview guide](../operations/REVIEW_PREVIEW.md) with the matching tested SHA and digest.

No scope deviations. No chart, project records, dependencies, CI configuration or live infrastructure changed. No merge, staging, production release, DNS change or Task 0.4 work. Owner acceptance remains pending.

## Owner acceptance — 2026-12-29

The owner confirmed [PR #11](https://github.com/tborkholder/the-observatory/pull/11) merged and the local site looked good after resolving a busy preview port. Main is `1b31f0e583e033118a989602d3e03a99834f8908`; [main CI run 52632513720](https://github.com/tborkholder/the-observatory/actions/runs/52632513720) succeeded. The independent review reconstructed all 82 Git blobs, reran all 35 Node tests, rebuilt the 22-file candidate, reproduced the final PR manifest digest exactly, verified the approved PDF and tested professional routes and direct PDF HTTP responses. The final PR run's 60 browser cases were verified using its hosted logs, not independently rerun. No merge blockers identified. Task 0.3C and milestone 0.3 are accepted. Release considerations (manual accessibility including the untagged PDF, portfolio link after cutover, trusted host preflight and preview startup error handling) transfer to [Task 0.4](../tasks/TASK_0.4_RELEASE_HARDENING.md). No site deployment, staging or DNS approval was given.
