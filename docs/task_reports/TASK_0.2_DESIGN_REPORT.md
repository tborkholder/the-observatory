# Task 0.2 planning — architecture, design and implementation brief

**Status:** proposal ready for owner review; implementation not started.  
**Date:** 2026-12-28 (owner local time) · **Baseline:** main `81f089810bccefebc3d47c8b0f60036add002212`.

## Objective and decisions

Define the next bounded milestone following owner merge of [PR #3](https://github.com/tborkholder/the-observatory/pull/3) and request to proceed. The reviewed static shell and original Observatory visual concept inform the design. Preserve the constitution, existing case studies, static route identity, color/typography language and fast travel. Proposed decisions are Canvas 2D visuals separated from native DOM controls, deterministic responsive paging, optional query-based selection, stationary targets and bounded ambient motion. [ADR 0005](../decisions/0005-canvas-dom-star-chart.md) records alternatives and trade-offs. The private concept was visually reviewed; no prototype source, image or access URL is included.

## Changed files

- [Star chart architecture](../architecture/STAR_CHART_ARCHITECTURE.md): scene projection, module boundaries, geometry, history, privacy, failure and lifecycle contracts.
- [Star chart design](../specifications/STAR_CHART_DESIGN.md): visual language, desktop/mobile wireframe, interaction and screenshot criteria.
- [Task 0.2 brief](../tasks/TASK_0.2_INTERACTIVE_STAR_CHART.md): implementation sequence, nine acceptance gates, verification matrix, scope locks, report and handoff.
- ADR 0005; README, AGENTS, architecture and roadmap references; ADR 0004 and Task 0.1A acceptance record; this report. No runtime, content, dependencies or CI changes.

## Verification

| Check | Result |
|---|---|
| Baseline main and PR #3 | Verified merged commit and successful [prior CI run](https://github.com/tborkholder/the-observatory/actions/runs/52411185739), including browser step. |
| `npm test` in isolated files from merged commit with planning changes | 18 passed, 0 failed/skipped; Node 24.24.0, npm 11.21.3 (local review environment). |
| `npm run build` | Eight routes plus 404. All 12 generated file SHA-256 hashes identical to those captured in independent review of PR #3's revised build. |
| Documentation links, changed-file and public-content review | Relative Markdown file references in changed documents resolve; documentation-only diff. No private prototype artifacts, private contact data, credentials or commercial game implementation introduced. |
| Browser re-run | Not run locally for this docs-only task. Existing suite unchanged; rely on prior hosted checks for baseline, and new PR CI for this docs branch. No claim that interactive chart has been implemented/tested. |

Local npm emitted an environment-specific unknown http-proxy config warning; test/build exited successfully. Actual chart visual review, additional contract and browser verification, performance measurements, assistive technology and physical device review remain future gates. No scope deviations or production changes. No site deployment or content approval is implied.

## Accountability and next step

Aurelia prepared this proposal and verified the baseline under the owner's direction. The owner reviews the proposed architecture/design and merges the planning PR before Codex implements the bounded task. The coding agent will deliver a distinct implementation report and actual PR evidence for owner review before advancing to 0.3. **Owner acceptance of the planning proposal pending.**
