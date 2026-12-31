# Observatory development roadmap — v0.1
**Status:** Milestones through 0.3 are accepted and merged. Task 0.4 release hardening merged and passed independent review. 0.4A merged. 0.4B merged. Local 1.0A tooling is under review. Production gates remain open. No production launch claim.

| Milestone | Deliverable | Observable acceptance gate |
|---|---|---|
| 0.0 Constitution / repository | Public-safe governance, architecture, registry contract, first CI baseline, repository created and verified | Owner reviews initial docs; fixture tests pass; no private material; public source confirmed; CI status recorded separately. |
| 0.1 Production shell and registry | Static routes, responsive layout/design tokens, project registry and route generator, index/About/contact/Behind the Build shell | Build validates registry; route links work without JS; unit/contract checks; initial browser matrix; placeholder contact/résumé clearly labeled or hidden pending approval. |
| 0.2 Observatory star chart | Native Canvas chart and DOM-aligned world navigation, selection/fast travel and graceful fallbacks | Selected world and index use same ID/route; keyboard/touch; no overlap at required widths; reduced motion/offscreen pause; failure/no-JS still navigable. |
| 0.3 Content and evidence | Reviewed initial case studies, AI engineering collection, downloadable public-safe résumé, verified contact, accurate project disclosure | Owner confirms résumé/contact/claims/assets; illustrative demos labeled, planned items distinguished; links verified; content rights reviewed. |
| 0.4 Release hardening | Behind the Build, accessible site, performance/security checks, deploy candidate | CI and browser/keyboard/zoom/contrast tests; budget results; no secrets; backup, staging and rollback verified; owner launch decision. |
| 1.0A Deployment and recovery | Local operator tooling and isolated recovery tests | Verify a specific main artifact, exercise failed and successful switches and compare all website bytes. |
| 1.0 Production launch | Site released to theborkholder.com, exact source commit/release | Owner authorizes domain cutover; verify HTTPS and canonical URLs, links, download, mobile and rollback; document deployment and evidence. |
| 1.x Expanded universe | AI Development Orchestrator and subsequent independent project demonstrations | Each project has public case study, evidence, own acceptance gates and release status. New worlds register without chart edits. |

## Completed implementation task — 0.1A
**Goal:** Build the production foundation, not the cinematic chart. The detailed coding-agent scope, deliverables and acceptance gates are in [Task 0.1A](../tasks/TASK_0.1A_PRODUCTION_SHELL.md).

The initial VPS has been configured and privately smoke-tested; see the [operations runbook](../operations/VPS_RUNBOOK.md). This does not move production deployment or DNS ahead of the release gates.

**Inputs:** Constitution, ARCHITECTURE.md, PROJECT_REGISTRY.md, ADRs, approved visual concept (available to owner), baseline contract tests.

**Scope:** Implement public registry loader + validation, static build command creating dist with landing/index/project/about/AI-engineering/behind-the-build/resume/contact routes using fallback public-safe sample content clearly labeled where necessary; CSS tokens and accessible header/footer; basic local preview; route/deep-link/JS-disabled tests. Introduce dependency only when justified, lock versions and document commands. Do not deploy or link unapproved personal résumé. Do not implement star chart in this task.

**Acceptance:** Build from clean checkout, generated routes and internal links exist, validated registry drives index and case study page generation, no JS needed for navigation, invalid record fails build, no private source/placeholder action falsely advertised, desktop/mobile base layout reviewed, test status recorded. Report changes, decisions, checks actually run, unresolved defects, and next-step recommendation in docs/task_reports/TASK_0.1A_REPORT.md. Owner review before beginning 0.2.

**Disposition:** Owner merged [PR #3](https://github.com/tborkholder/the-observatory/pull/3), confirmed checks and requested 0.2 planning. See the [acceptance addendum](../task_reports/TASK_0.1A_REPORT.md). Unexecuted manual checks remain release gates.

## Completed implementation — 0.2

The [planning PR](https://github.com/tborkholder/the-observatory/pull/4) defined the [design](../specifications/STAR_CHART_DESIGN.md), [architecture](../architecture/STAR_CHART_ARCHITECTURE.md), [ADR 0005](../decisions/0005-canvas-dom-star-chart.md) and [Task 0.2](../tasks/TASK_0.2_INTERACTIVE_STAR_CHART.md). The implementation adds optional registry-driven chart navigation while preserving the static routes. The owner merged [PR #6](https://github.com/tborkholder/the-observatory/pull/6) after refinement and confirmed checks. See the [0.2 report](../task_reports/TASK_0.2_REPORT.md). This is development milestone acceptance, not deployment or additional content approval.

## Content and evidence — 0.3

[Task 0.3](../tasks/TASK_0.3_CONTENT_AND_EVIDENCE.md) follows the [content specification](../specifications/CONTENT_AND_EVIDENCE.md) and [review preview architecture](../architecture/REVIEW_PREVIEW.md). The owner accepted [0.3A](../task_reports/TASK_0.3A_REPORT.md) after PR #9 merged and selected local preview. The owner accepted [0.3B](../task_reports/TASK_0.3B_REPORT.md) after PR #10 merged and approved the professional content, LinkedIn destination and exact public PDF for [0.3C](../tasks/TASK_0.3C_PROFESSIONAL_PAGES.md). The owner confirmed [PR #11](https://github.com/tborkholder/the-observatory/pull/11) merged and the local preview looked good; the [final main run](https://github.com/tborkholder/the-observatory/actions/runs/52632513720) succeeded. See the [0.3C report and acceptance addendum](../task_reports/TASK_0.3C_REPORT.md). Milestone 0.3 is accepted. Manual accessibility, host trust and launch verification remain release gates.

## Release hardening — 0.4

[Task 0.4](../tasks/TASK_0.4_RELEASE_HARDENING.md) and the [release hardening design](../architecture/RELEASE_HARDENING.md) define the candidate, preview/production policy, discoverability, accessibility and performance checks, and isolated release/rollback rehearsal. [PR #12](https://github.com/tborkholder/the-observatory/pull/12) merged the plan. [PR #13](https://github.com/tborkholder/the-observatory/pull/13) merged the implementation; [main CI run 52639649663](https://github.com/tborkholder/the-observatory/actions/runs/52639649663) succeeded and independent review verified the exact 24-file main artifact. See the [0.4 report and review addendum](../task_reports/TASK_0.4_REPORT.md) and [release checklist](../operations/RELEASE.md). Completion of isolated work cannot establish live host readiness. Keep actual staging optional and owner-gated; no public DNS, TLS, firewall, Caddy or other live changes in the implementation task. Explicit host preflight and launch approval are required before Task 1.0.

## Final visual refinements — 0.4A

The owner requested [Task 0.4A](../tasks/TASK_0.4A_FINAL_VISUAL_REFINEMENTS.md): correct shared brand-link alignment/hover, strengthen ambient chart motion without moving targets, re-verify accessibility/performance and the immutable release candidate. Only after the owner reviews and accepts the refinement should separate 1.0 host preflight/launch authorization proceed. New worlds remain later work.

## 0.4B · From FTP to AI

0.4A merged in PR #15. [0.4B](../tasks/TASK_0.4B_OBSERVATORY_TIME_MACHINE.md) refreshes the professional homepage, on-demand chart and optional Time Machine. [PR #16](https://github.com/tborkholder/the-observatory/pull/16) merged. Independent verification and local main preflight passed.

## 1.0A · Deployment and recovery

[Task scope](../tasks/TASK_1.0A_DEPLOYMENT_AND_RECOVERY.md) and [operator guide](../operations/OPERATOR.md) cover disposable rehearsals only. Human usability review, actual off-host restore, host verification and owner launch decision remain open. Select and verify a fresh main artifact after merge.

## Later project sequence
1. AI Development Orchestrator — independent application, use its workflow to manage subsequent projects where it actually improves engineering.
2. Intelligent Dashboard Builder — original, synthetic-data implementation; no former employer code.
3. Local AI Workbench — independent app demonstrating model integration and meaningful evaluation.
4. AI-assisted Game Design Lab — constrained procedural generation and deterministic evaluation.
5. Intelligent Media Production showcase — authorized scene and pipeline demonstrations.

Each system gets its own constitution/design decisions, implementation and appropriate license. Portfolio references do not certify the project is released.

Additional future world candidates, subject to separate editorial and asset approval: a public-safe description of Hoot & Co. (independent commercial game, no private source or unreleased assets) and applied design/fabrication or AI-assisted remodeling case studies. Emphasize the owner's actual problem-solving, design, implementation, validation and human/AI roles. Preserve privacy and provenance of photographs, household details and project evidence. These are possibilities, not public project records or 1.0 requirements.
