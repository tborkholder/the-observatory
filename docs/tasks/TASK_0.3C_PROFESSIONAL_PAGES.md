# Task 0.3C — Professional paths and public résumé

**Status:** 0.3B accepted. Owner approved the exact public copy, contact and PDF. Implementation accepted by the owner after PR #11 merged. See the [report and acceptance addendum](../task_reports/TASK_0.3C_REPORT.md).

**Branch:** `feat/task-0.3c-professional-pages` · **Report:** `docs/task_reports/TASK_0.3C_REPORT.md`

## Objective
Make the portfolio immediately useful for a recruiter, engineer or collaborator. Use [content and evidence plan](../specifications/CONTENT_AND_EVIDENCE.md). Obtain exact approved professional copy and public document; do not extract or publish private career packet, obsolete contact details or privately tailored applications. Preserve quick navigation. The public professional story supports the case studies rather than duplicating an entire résumé.

## Scope
- About: concise public-approved professional narrative, skills, previous experience roles and work interests; exact titles/dates and truthful technical scope. Link to relevant canonical case studies, not raw histories.
- Résumé: short professional overview with ordinary link to a specifically owner-approved public PDF. Accept only that exact final file after review of its text, metadata, rights, contact details and personal data. If not approved, keep readable page and explicit pending state, no dead download. Build explicit binary asset allowlist (never copy arbitrary folder or source packet), path, MIME and file content/hash checks. Extend artifact/preview validation for the approved file. No unnecessary runtime JS or embedded viewer.
- Contact: verify and retain owner-approved working LinkedIn destination by default; additional email or links only with explicit consent. No contact form, database or tracking. AI Engineering/Behind the Build: concise genuine methodology, role split, verified reports/commit links and limitations. Avoid inflated outcome or test claims.
- Extend content model for page-level plain-text sections and explicitly reviewed link list only as needed; preserve static paths and metadata. No dependency-heavy redesign.

## Acceptance
- [ ] Owner explicitly accepts exact About, résumé, contact, AI Engineering/Behind the Build wording and source/asset permissions prior to public commits. Approved public PDF (if provided) is byte-verified; normal browser can download directly; correct content type, no private metadata or contact details beyond approval. Missing PDF/approval remains a 0.3 release gate, not a passing completion.
- [ ] Verify every route and link with JS disabled, including PDF on real browsers and host-independent static artifact; test missing/unapproved asset failure or hidden pending state. No fictitious publication, broken external links, arbitrary new asset paths or unapproved materials. Native selection and registry tests remain passing.
- [ ] Check wide/mobile/keyboard/reduced motion, contrast/axe, all existing and new Node/build/browser checks, artifact manifest and preview workflow. Review actual generated output; distinguish tool-based accessibility checks from manual conformance (0.4).
- [ ] Public-safe task report with approval, exact revision, actual proof/limitations, review preview and no unapproved publication/deployment. Owner decides if 0.3 is accepted and all release-hardening inputs are ready. No DNS, production release or 0.4 implementation in this task.
