# Project Registry v1 — Functional contract
**Status:** baseline candidate · **Date:** 2026-12-28

The initial registry is a single JSON document with `schemaVersion: 1` and `projects: []`. It contains **public-safe records only**; drafts with private details go outside the repository. A concept may be public if explicitly labeled concept and approved. The fixture is fictitious and for tests only.

| Field | Type / meaning |
|---|---|
| id | immutable kebab-case ID; unique; independent of visual order |
| slug | stable route segment; unique kebab-case |
| title, summary, role | nonempty plain text; owner role accurately described |
| category | engineering, ai-engineering, games, creative, experiments |
| status | concept, prototype, in-development, released, archived |
| featured | boolean |
| tags | nonempty unique strings describing verified technologies or scope |
| visual | seed integer 0–4294967295; palette of 2–4 hex colors; scale positive .5–2; orbitGroup integer 1–5. Renderer owns layout. |
| evidence | zero or more structured claims, value/description, basis, versionOrDate; optional verified HTTPS source. Basis: public-source, firsthand, measurement, illustrative. Illustrative evidence must display as such and never support a professional outcome claim. |
| links | array with label, kind (source, demo, article), href (HTTPS external or same-origin absolute path); no links to credentials or private files. Missing link means do not display an action. |

Derived canonical URL: `/projects/<slug>/`. Public intros, summaries, links and metrics should be authored once and reused. Route/case study text will live in public-approved files keyed by ID in milestone 0.1; the generator must fail if any required case-study file is missing. Registry does not promise content ownership or verification merely because data passes the structural validator.

## Validation
- Reject absent/unknown fields and duplicate ID/slug; reject unsupported version, invalid enums and unsafe link schemes or network-path links (`//`).
- Validate required type/shape, palette, scale, orbit group, evidence basis, and visual seed bounds in CI.
- For published demo/source links, human review destination and permissions; pre-release checks should verify external availability separately. No secrets in URLs, private attachment links, or arbitrary HTML.
- Validate ownership and scope, asset attribution, claims, and whether a demo is illustrative or live during editorial acceptance; JSON schema alone cannot establish truth.
- New project acceptance: add record + case study (+ authorized media if any); no renderer edits required. Unit and browser tests assert both index and chart resolve the same route.

A machine-readable schema and dependency-free contract validator are provided under `src/contracts/`. The static build calls the validator before writing output. Each ID must have exactly one entry in `src/content/studies.json` with nonempty plain-text fields `problem`, `design`, `implementation`, `tradeoffs` and `limitations`. Unmatched entries fail the build. The shell accepts exact generated page paths and a reviewed list of HTTPS destinations. Portable slug paths exclude Windows device names and components over 255 characters.
