# Task 0.3A — Repeatable review preview

**Owner acceptance pending.** [PR #9](https://github.com/tborkholder/the-observatory/pull/9) on `feat/task-0.3a-review-preview` from main `9d2a5a8` after planning PR #7. Tooling `cbb586a`, guide `8b66e81`, tested correction `da95c1b5addfee36114cde7395459ac217d3a81f`. This report follows the verified candidate. Subsequent report-only commits generate a new test merge and artifact. Use each run's own SHA and digest.

## Objective and scope

Provide local branch review, a reproducible public-safe artifact of the tested checkout and a separately authorized private-stage procedure under [ADR 0006](../decisions/0006-review-artifacts-and-private-staging.md). Codex implemented the helpers, tests, CI and guide and ran the checks below. No portfolio, runtime, dependency or production changes. No host access, key provision, credentials, DNS, firewall, automatic deploy, merge or Task 0.3B. No scope deviations.

## Review now

The [Windows and staging guide](../operations/REVIEW_PREVIEW.md) covers detached worktrees, retrieval and rollback. The local verified candidate at [127.0.0.1:4174](http://127.0.0.1:4174/) was served from the extracted local package at `da95c1b`. This URL works only while that process runs. For fresh development use `npm.cmd ci`, `npm.cmd test`, `npm.cmd run build` and `npm.cmd run preview -- 4173` in a separate worktree. Choose a free port, restart only your own process and refresh after rebuilding.

### Actual PR artifact verified before recording this report

| Evidence | Value |
| --- | --- |
| Successful Linux run | [52480610678](https://github.com/tborkholder/the-observatory/actions/runs/52480610678), PR 9 |
| Actual tested merge SHA | `5729900664ad65416b65614c60a9d690f548f662` |
| Artifact ID and name | [18126623506](https://github.com/tborkholder/the-observatory/actions/runs/52480610678/artifacts/18126623506), `observatory-5729900664ad65416b65614c60a9d690f548f662` |
| Archive SHA-256 from GitHub | `820bfd1d76954655eca94854d34b47e02e845f51e8ad5e8a3efee69ef04050ae` |
| Manifest SHA-256 from job | `e51fa6ba49a04117617ec2651b9d6afc38e8b7d614324185b43e93af84a13721` |
| Retention | 14 days, reported expiry 2027-01-12 08:22:29 UTC, subject to earlier deletion |

Downloaded the actual ZIP via GitHub, checked its SHA-256, fetched the PR merge ref into a separate checkout, matched HEAD to the job log and used `scripts/Expand-Review.ps1` with the independent manifest digest. Verified run, PR and commit. Served the verified snapshot with no local install or build in that checkout. All 19 response bodies matched the working build byte for byte, including the 404 body. Noindex was present. Manifest, prefixed dist, source and unknown routes returned 404. The separate [branch push](https://github.com/tborkholder/the-observatory/actions/runs/52480599345) also passed. Only successful PR and main jobs upload artifacts. Treat them as public to eligible readers. Hashes alone do not authenticate the source.

## Changes and decisions

- `scripts/candidate.mjs` contains the existing generator and validations, separated from `scripts/build.mjs` output replacement. Packaging compares the tested files to the generated candidate in memory. The preview never rebuilds downloaded files.
- `scripts/artifact.mjs` derives paths from static routes, validated public project slugs and named assets independently of downloaded metadata. It rejects missing, extra, linked, special and changed files. Canonical sorted SHA-256 entries include the actual Git revision and applicable run and PR numbers outside the webroot. Identical metadata and bytes give an identical manifest. Run identifiers and ZIP container metadata may vary.
- `scripts/review.mjs`, `scripts/preview.mjs`, `scripts/Expand-Review.ps1` and `package.json` provide packing, strict extraction, verification and a loopback-only snapshot. PowerShell creates only known regular files in a new temporary directory and limits uncompressed output to 32 MiB. The snapshot serves verified buffers even if files change on disk.
- `.github/workflows/ci.yml` retains read-only contents permission and all tests. Verified the official [upload-artifact v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2) tag with `git ls-remote` and pinned `cf430e030ddbb5b0abf93d22962f4752f3646cd9`. Upload is limited to the newly prepared package. No staging credentials or privileged trigger.
- `tests/artifact.test.mjs` covers integrity, path safety and temporary promotion. README, `docs/architecture/REVIEW_PREVIEW.md`, `docs/operations/REVIEW_PREVIEW.md` and this report describe the workflow and gates.

## Executed verification

Windows Node 22.23.2 and npm 10.9.8. Baseline install, 23 Node checks and build passed. Repeated from a fresh `git clone --no-local --single-branch` at `da95c1b` after the Linux fix.

| Check | Result |
| --- | --- |
| `npm.cmd ci` and `npm.cmd test` | Install succeeded. 27 passed, 0 failed, 0 skipped, including 23 existing and four new checks |
| `npm.cmd run build` | Eight routes plus 404. All 19 SHA-256 hashes matched across checkouts and separately against an unmodified build of main |
| `npx.cmd playwright install chromium firefox webkit` and `npm.cmd run test:browser` | Successful install. 39 passed in 37.6 seconds, 13 per engine, 0 failed or skipped |
| `npm.cmd run review:pack` | Both clean local runs produced manifest SHA-256 `51bf68629be726aaa23f7ae7f2d2a73ba2cbbf66a110101bf6b53aa2520839cb` without CI references |
| Local ZIP round trip and `npm.cmd run review:verify` | 19 files verified. Additional ZIPs containing traversal, absolute, duplicate, extra or symlink entries rejected. Verified preview opened in Chromium and the chart link reached the case study |
| Hosted Linux PR | 27 Node and 39 browser checks passed before packaging and upload. Tested actual merge checkout above |
| `git diff main --check` and public-boundary review | Clean. No changes under `src/`. Inspected artifact file set and searched output for fixture, private key, commercial game, email and API key markers. No matches |

**Resolved defect.** Initial Linux CI rejected the implementation because the linked-directory test did not throw. A trailing separator forced POSIX to follow the final symlink before inspection. Normalizing the directory argument before lstat and adding trailing-separator regressions fixed it. The failing revision produced no accepted artifact.

## Dry run and open gates

The temporary test verified two releases, refused a tampered third before switching, promoted a candidate, checked the files, forced a revision mismatch and restored the original verified release. Linux CI used atomic symlink rename. Windows simulated the switch with atomic pointer-file replacement. The documented host hash checker also passed offline against the local extracted copy. No test touched a service or production path.

**Outstanding operational gate, blocks real staging.** Owner authorization, provider confirmation of host provenance and unique keys, live Caddy version and validation, listener and firewall checks, transfer, permissions, authenticated tunnel and actual host promotion, smoke tests and rollback were not performed. Use local review until those checks are independently satisfied. The example is not an applied configuration. Public HTTPS staging would need a separate reviewed plan. Owner review of the tooling remains pending independently of any hosting decision.
