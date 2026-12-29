# Task 0.3 — Contents, evidence and review workflow

**Status:** 0.3A and 0.3B accepted, 0.3C implementation under review · **Date:** 2026-12-29

**Baseline:** accepted 0.2, main `ada1d66020671eec6532cec06790cc76d9b40ce1` after [PR #6](https://github.com/tborkholder/the-observatory/pull/6).

## Goal

Make the Observatory a usable, evidence-led professional portfolio with a repeatable preview lane. Work in three bounded slices with separate owner reviews. Do not deploy production or alter the existing production domain. Read AGENTS.md, constitution, architecture, registry contract, [content requirements](../specifications/CONTENT_AND_EVIDENCE.md) and [roadmap](../milestones/ROADMAP.md).

| Slice | Scope | Handoff gate |
|---|---|---|
| 0.3A | [Review preview workflow](TASK_0.3A_REVIEW_PREVIEW.md) | Repeatable branch preview, CI artifact and private staging procedure; no content publication. |
| 0.3B | [Initial worlds and case studies](TASK_0.3B_INITIAL_WORLDS.md) | Owner approves each exact public entry first; accepted records render from one registry, evidence and accessible links verified. |
| 0.3C | [Professional pages and public résumé](TASK_0.3C_PROFESSIONAL_PAGES.md) | Owner-approved professional copy and explicit public résumé/privacy acceptance; verify all actions and provenance. |

Start 0.3A after the planning PR is accepted. 0.3B and 0.3C require separate editorial approval before implementation; the planning merge is not permission to publish specific claims or assets. Owner may approve a smaller first constellation. Do not wait for staging hardware/network permission to use the local review lane.

## Overall acceptance

1. Exact tested branch/commit can be viewed locally and obtained as a versioned public-safe CI artifact; private stage promotion is manual/authorized; no DNS cutover.
2. Existing project ID, all canonical routes, direct links, static/no-JS behavior and 0.2 chart semantics remain correct. New approved records require no renderer edits.
3. Page-level narrative, role, status, stack, verified evidence, limitations, source/demo actions and ownership are accurate; no fictional content outside isolated fixtures. AI Engineering and Behind the Build distinguish human and AI work.
4. On desktop/mobile (320/390/768/1024/1440), keyboard/touch and reduced motion, visitors can reach every public world, About, résumé and contact with no hidden or dead actions. Test populated actual registry, static routes, site metadata, failures and updated Playwright/axe matrix.
5. Each slice has separate branch/PR and a public-safe task report with baseline, exact commit, changed files, acceptance evidence, executed pass/fail/skip counts, content review and remaining limitations. Owner accepts each before progression. 0.3 completion requires owner-approved public contents and validated résumé/contact; otherwise record explicitly incomplete gates. Full WCAG, performance/security, production hosting, TLS, DNS and rollback remain 0.4/1.0 gates.

No new backend, AI API, site redesign, camera/physics, analytics, paid platform or independent demo-development project. Do not publish unapproved material even to a feature branch, CI artifact or staging preview. No direct merges by agents.
