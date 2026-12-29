# Task 0.3 planning — contents, evidence and review preview

**Status:** proposed for owner review · **Date:** 2026-12-29  
**Baseline:** accepted Task 0.2 at `ada1d66020671eec6532cec06790cc76d9b40ce1`.

## Objective and decisions

Define a three-slice implementation sequence and proposal for repeatable owner previews. The owner confirmed merge of PR #6 and successful checks, asked to plan 0.3, select initial projects and enable viewing progress. Recommend 0.3A local preview + verified CI artifacts + optional private staging workflow, then 0.3B approved worlds, then 0.3C professional pages. Existing public-safe candidates from constitution inform the proposed initial constellation: Observatory, Galaxy Engine, dashboard architecture, legacy simulator restoration, Yesterday After Dark. No actual approval of new world text, metrics, links or materials implied. Hoot & Co. remains separate commercial description-only candidate pending explicit owner permission. No implementation, server access, deployment, DNS change or publication of new case-study content.

## Changed files

- [0.3 umbrella](../tasks/TASK_0.3_CONTENT_AND_EVIDENCE.md), [0.3A preview](../tasks/TASK_0.3A_REVIEW_PREVIEW.md), [0.3B initial worlds](../tasks/TASK_0.3B_INITIAL_WORLDS.md), [0.3C professional paths](../tasks/TASK_0.3C_PROFESSIONAL_PAGES.md).
- [Content specification](../specifications/CONTENT_AND_EVIDENCE.md), [review preview architecture](../architecture/REVIEW_PREVIEW.md), [ADR 0006](../decisions/0006-review-artifacts-and-private-staging.md).
- README, AGENTS, architecture, roadmap, ADR 0005 and 0.2 report: accepted baseline and proposed next scope. This report.

## Evidence

| Check | Result |
|---|---|
| Baseline | Verified owner merge of PR #6, actual main SHA and previous corrected-head successful CI. |
| Independent Node tests | 23 passed, 0 failed/skipped in isolated copy of exact Git tree with documentation changes (Node 24.24.0, npm 11.21.3). |
| Build | Eight routes + 404; all 19 generated SHA-256 hashes matched same merged baseline built before docs edits. |
| Documentation and scope | Relative file refs checked; diff Markdown-only. No source, dependencies, CI, new project records, private packet data or assets introduced. |
| Browser tests | Not rerun locally for this docs-only task. Prior verified CI completed 39 browser scenarios. New planning PR CI independently required. |

Local npm environment warned about unknown http-proxy config; tests/build succeeded. No new functionality claimed. Actual artifact implementation, preview portability, promotion/rollback dry-run and any owner-authorized hosting or HTTPS endpoint verification are future checks. No host readiness or privacy certification inferred. Owner chooses private preview access mode; local view is available already.

## Accountability

Aurelia prepared this plan under owner direction. Owner reviews and merges the planning PR to authorize only 0.3A packaging/tooling; separate content approvals and host operations remain gated. Implementation and publication acceptance remain pending. **No owner approval inferred for the new plan, candidate copy, résumé assets or staging exposure.**
