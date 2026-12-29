# ADR 0006 — Local preview, immutable review artifacts and optional private staging

**Status:** Proposed for owner review · **Date:** 2026-12-29

## Decision
Retain the static portable build. Add repeatable local branch review and post-verification CI artifacts linked to the exact tested checkout SHA. Stage only deliberately selected public-safe artifacts to a distinct private loopback Caddy root with owner-controlled SSH forwarding, subject to host trust checks and separate owner permission. A password-protected HTTPS staging subdomain is optional with separately reviewed exposure changes. No automatic deploy, new host or DNS cutover. [Preview architecture](../architecture/REVIEW_PREVIEW.md) and [Task 0.3A](../tasks/TASK_0.3A_REVIEW_PREVIEW.md) specify verification and handoff.

## Alternatives and tradeoffs
- Local-only view is immediate, but does not verify hosted parity or share an identical candidate across machines. Keep it as the default fast workflow.
- Public preview hosting or anonymous per-PR URLs simplify sharing but expose unfinished content. Public artifacts already require public-safe files; separate access-controlled preview does not make public Git private.
- Automatic SSH deployment on every PR speeds publishing but makes credentials, untrusted code, rollback and owner approval harder to control. Defer automation until an evidence-based release process with restricted credentials is separately approved.
- A dedicated HTTPS stage could support different devices; exposing another listener and DNS requires trustworthy host, reviewed TLS/auth/access controls and separate owner action. Use loopback initially or local review until approved.

No new application server/dependency or change to constitutional rules. Production launch approval remains separate.
