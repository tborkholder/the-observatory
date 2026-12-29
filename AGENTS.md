# Observatory — repository working instructions

Read README.md, docs/CONSTITUTION.md, docs/architecture/ARCHITECTURE.md, docs/specifications/PROJECT_REGISTRY.md, and the current milestone/task before editing. Constitution governs architecture and release requirements. Respect approved decisions; do not invent approval.

## Workflow
- Work from a bounded task with explicit scope, acceptance criteria, constraints, and expected report path. Inspect existing code and tests before changes.
- Use short-lived branches and reviewable commits; do not rewrite published history or modify unrelated features. Never publish secrets, customer material, private source packets, raw chats, personal data or unapproved artifacts.
- Prefer native HTML/CSS/ES modules and small pure functions. Keep content, scene rendering and semantic navigation separate. Do not introduce a dependency, server, framework or platform service merely for convenience.
- Preserve accessibility, responsive behavior, deterministic registry linking and progressive enhancement. New project records must not require changes to view/rendering code.
- Run `npm test` and any task-specific checks/build/browser verification. Distinguish executed passing/failing checks from not-run checks. Never describe an unexecuted test as passing. Keep known gaps visible.
- Be economical with context, outputs and prompts. Focus on evidence and reproducibility rather than repetitive status. If blocked, state the concrete blocker, attempted safe recovery, and decision needed. Do not bypass approval or security.
- Produce a public-safe task report in docs/task_reports/ with task ID, objective, changed files, decisions, evidence/commands/results, known issues, scope deviations and explicit owner's acceptance status. If an issue threatens scope or release, stop and ask.
- Human owner approves production changes, publication of content, DNS/hosting cutover and substantive architectural rule changes. AI may propose and implement; do not assert owner acceptance without evidence.

## Current state
Task 0.1A static shell and Task 0.2 star chart are accepted and merged. Task 0.3 is proposed in docs/milestones/ROADMAP.md and its linked task briefs. Start 0.3A only after planning PR acceptance; 0.3B/C require separate explicit content approval. Public Git branches and artifacts are not private editorial workspaces. Do not describe production deployment as complete.
