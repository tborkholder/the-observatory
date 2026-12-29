# Release hardening design — Task 0.4

**Status:** proposed for owner review · **Date:** 2026-12-29  
**Companion:** [Task 0.4](../tasks/TASK_0.4_RELEASE_HARDENING.md)

Task 0.3 is accepted. Task 0.4 is a release-engineering milestone, not a redesign or permission to deploy. The intended production domain remains https://theborkholder.com; keep the owner-selected local preview workflow. The static site is already portable. No Node, Docker, Django, database or model service is needed to serve it in production; host Caddy serves the immutable files. Docker may be used in an isolated rehearsal or for later independent applications.

## 1. Build once, promote the same bytes

```mermaid
flowchart TD
    G[Reviewed main / tested commit] --> B[CI: test and deterministic build]
    B --> V[Exact dist + manifest; verify ZIP and hashes]
    V --> L[Local verified preview]
    V --> R[Isolated Caddy + rollback rehearsal]
    L --> O[Owner review and acceptance]
    R --> O
    O --> P[Separate owner host preflight and launch decision]
    P --> S[Optional private loopback stage / approved production promotion]
    S --> T[HTTPS and DNS smoke after authorization]
    T -->|Failure| U[Restore saved verified release/config/DNS]
```

Artifact identity: actual tested SHA, GitHub repository/workflow event/run, reviewed head and base, manifest SHA-256, archive SHA-256, file count, expiry, and immutable release path. PR merge artifacts are for review. Production selects a successful **main** checkout (or separately reviewed exact release revision from main) after merge. Do not alter HTML after CI, rebuild remotely, serve manifest or insert environment-dependent asset bytes. Store matching verified archive and provenance privately/off-host before retention expires. CI cannot promote anywhere.

## 2. Environment and HTTP response contract

| Behavior | Local development or verified preview | Private stage | Authorized production |
|---|---|---|---|
| Reachability | 127.0.0.1 only | loopback via owner SSH tunnel; optional authenticated HTTPS needs separate approval | Caddy 80/443, canonical HTTPS apex, www redirects if approved |
| HTML metadata | Same canonical production URLs and public copy | Identical artifact | Identical artifact |
| Indexing | X-Robots-Tag: noindex, nofollow on all responses | Same, never access control | normal canonical pages eligible; noindex on errors and direct PDF |
| Cache | no-store for all responses | no-store for all responses | unversioned HTML/assets revalidate (e.g., Cache-Control: no-cache); error/PDF no-store; no immutable caching for mutable URLs |
| Security | restrictive response headers and actual browser tests | same policy | same policy plus approved HTTPS-only HSTS after TLS verified |
| Route mapping | allowlisted paths; correct 200/404 and MIME | immutable verified dist root; actual Caddy | same as stage with environment header changes only |

Normal HTML must **not** contain a blanket noindex tag in the launch candidate; 404 keeps it. This permits same-byte promotion and does not authorize exposure. Preview/stage keep HTTP noindex for *all* routes and remain private. robots.txt describes released URLs; crawler directives cannot protect confidential data. The public PDF is intentionally downloadable but not intended for independent indexing. This is a proposed owner-visible policy, not a privacy guarantee. Verify no conflicting headers at launch.

Start with CSP: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'`. Validate actual Canvas/CSSOM behavior, scripts/modules, image fallback, PDF download, no-JS and error pages in each required engine. Narrow approved exceptions only with test evidence. Deliver as HTTP header including on errors, never rely on meta for frame-ancestors. Also set X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin (or stricter), X-Frame-Options: DENY, Permissions-Policy disabling unused camera/microphone/geolocation; document exact values and test. No cross-origin services, no CORS wildcard, no new state or collection. HSTS only on real approved HTTPS after TLS and redirect/rollback validation; no preload or includeSubDomains by default. No HSTS on loopback. Compression via Caddy where supported; compare decoded bytes. Explicit MIME for .mjs/.json and application/pdf; error pages text/html; HEAD/GET correct, other methods deliberate 405/404 without mutation. Direct /404.html and missing assets return 404 (not a soft 200). Redirect noncanonical directory paths consistently, test actual Caddy behavior; do not serve .git, manifest, source, dotfiles, arbitrary PDFs or directory listing. Never expose a directory containing more than the verified dist. 

Caddy examples should have shared serving/header logic and separate loopback and production blocks, with production configuration not automatically activated. Validate host match, redirects, standard file_server and handle_errors with actual response tests. Isolated local test uses temporary root and free loopback port, no public TLS issuance or admin listener; validate config without assuming the VPS version. Keep routes stable, no rewrite-all-to-index SPA fallback. See [Caddy file_server](https://caddyserver.com/docs/caddyfile/directives/file_server), [handle_errors](https://caddyserver.com/docs/caddyfile/directives/handle_errors), [header](https://caddyserver.com/docs/caddyfile/directives/header), [automatic HTTPS](https://caddyserver.com/docs/automatic-https) and [Google's indexing header guidance](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag). The local verification, not the template alone, is evidence.

## 3. Candidate promotion and rollback

Use [ADR 0006](../decisions/0006-review-artifacts-and-private-staging.md) and extend the existing [review guide](../operations/REVIEW_PREVIEW.md); no weakening its verification or owner gates. Suggested isolated structure, not a live command:

```
/srv/observatory/
  staging/releases/<tested-sha>/dist/
  staging/current -> releases/<tested-sha>
  production/releases/<tested-sha>/dist/
  production/current -> releases/<tested-sha>
```

Each release has manifest alongside dist, private admin-owned; public server receives read-only access to dist only. Confine incoming transfer outside webroots, validate parents/entries (no symlink, hardlink or special files), canonical manifest/approved file allowlist and independent digest. Verify before promotion; use new path, immutable permissions, atomic symlink rename on same filesystem; save previous verified target and config in protected operator record. No root-owned path writable by service or transfer account. One operator, no overwrite/reuse or cleanup while rollback needed. Recheck manifest both after freeze and after rollback. Verify actual serving, not only pointer existence. Evidence: good A, good B, rejected tampered C, failed smoke on candidate with A restored, first-deploy withdrawal with no previous pointer; test backup/restore in disposable environment. Rollback DNS/config when relevant, not just symlink; verify fresh health afterwards. Keep prior VPS and working domain until the owner verifies new production and authorizes cancellation. Preserve rollback through observed cache/TTL window.

## 4. Owner-only gate before any live action

Existing VPS was hardened and served a loopback placeholder; host login history predated provision. Retained provider template history is plausible but unconfirmed. Neither port forwarding nor good local tests establish host trust. Require provider confirmation of clean image and unique SSH host keys **or** a clean reprovision and re-verification. Use trusted console to check fingerprints; no private keys, console token, IP/account inventory, provider support transcript or raw logs in repository/task report. Confirm current service/OS/security updates/failed units, SSH test, firewall IPv4/IPv6 incl. Docker-published ports, recovery access, and Fail2Ban enforcement via safe owner-controlled check, backup saved privately and restoration tested. Check Caddy version, current config, placeholder, roots, service account and listeners. Preserve prior DNS zone records (A/AAAA, www, TTL and unrelated entries); owner records baseline and previous target locally. Stage only with explicit approval for exact candidate and isolated loopback root. If local-only review suffices, still need a trusted host and actual preflight before launch. Launch is separate Task 1.0; owner authorizes exact plan and candidate before SSH/config/firewall/TLS/DNS changes. Keep HTTPS certificates and operational secrets solely on host; no automated deployments. Confirm apex and www decision, HTTP-to-HTTPS, certificate hostname and renewal, canonical metadata, real bytes, mobile and external network, PDF link, indexing headers, no leaked listeners; rollback on any critical failure and verify old service. No claims of live readiness without executed checks.

## 5. Scope and approval

Local automated gates and isolated rehearsal may be implemented in 0.4. Human accessibility review, approval of the exact new share asset, current host trust/backup/restore and live preflight are separate owner steps with explicit status; failures affecting critical navigation, privacy/security, artifact integrity or deployment rollback block launch. Untagged approved PDF stays unchanged unless separately approved; accessible HTML is retained. Field performance and search/social crawler ingestion cannot be measured honestly before live release, report lab method and verify after launch. Code merge is not deployment authorization. Escalate material architectural changes via ADR; this design retains accepted constitutional rules and provider portability.
