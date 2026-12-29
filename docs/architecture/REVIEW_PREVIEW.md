# Observatory review preview architecture

**Status** Local review and CI packaging implemented for owner review. Private staging is optional and unverified. See the [review preview guide](../operations/REVIEW_PREVIEW.md) for exact commands.

The user must be able to see a candidate while development progresses. The public site still has **no production release**. This is a staged review workflow, not a production deployment system. Use the already provisioned VPS only with the owner's separate approval; no additional hosting subscription required.

```mermaid
flowchart LR
  A[Task branch or worktree] --> B[Local build and loopback preview]
  A --> C[PR CI: build and tests]
  C --> D[Versioned static artifact + hashes]
  D --> E[Owner verifies exact candidate]
  E --> F[Optional private VPS staging]
  F --> G[Owner visual and functional review]
  G --> H[Owner merge]
  H --> I[Production release gate later]
```

## Three lanes

| Lane | When to use | Access |
|---|---|---|
| Local branch preview | During edits; rebuilt as often as desired | `http://127.0.0.1:4173/` (or explicit alternate port). |
| Verified review artifact | Every successful CI PR revision or main run | Download from the appropriate Actions run; manifest identifies actual tested commit, not an assumed branch head. |
| Optional private stage | Selected candidate reviewed on hosting environment | Caddy loopback-only and authenticated SSH tunnel initially. Owner may request independently secured HTTPS stage later. |

Local branch view is fastest. Use a separate review checkout if Codex is editing or main is dirty. Rebuild/restart the existing preview when reviewing a new revision, not a stale browser tab. The application uses root-relative links and works at the root of a dedicated origin; do not stage under a URL subpath without explicit build changes. No staging-specific public app state. Development noindex is not an access control.

CI builds and tests before packaging an artifact. GitHub Actions artifacts are retrievable by readers of a public repository: only approved public-safe output by design. See [workflow artifacts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts) and [download instructions](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts). Do not provide SSH secrets to pull request jobs, push to a VPS automatically or run untrusted artifacts on the host. Verify PR origin, successful run, actual checkout SHA, exact allowlisted files and SHA-256 before accepting; a checksum alone is integrity, not provenance. No staging from an unreviewed external fork.

## Proposed private hosting behavior

Keep existing placeholder and production roots untouched. With owner permission and verified host provenance, use a distinct loopback Caddy site, port selected after checking listeners (example 8081), and staging-only root outside home (example `/srv/observatory/staging/releases/<commit>/dist` plus a current pointer). Serve only generated files, no browse, no app backend, 404 remains 404, correct module/JSON/PDF MIME when applicable, noindex and no-store. Validate Caddy config before an approved reload, verify loopback bind and access via separate local SSH port forward. See [bind](https://caddyserver.com/docs/caddyfile/directives/bind), [file_server](https://caddyserver.com/docs/caddyfile/directives/file_server), [handle_errors](https://caddyserver.com/docs/caddyfile/directives/handle_errors). Private staging must not expose the transfer directory, source, CI manifest or secrets.

Owner retains the last known good immutable artifact. Transfer selected verified candidate into a temporary staging area, verify contents, install read-only release, switch pointer atomically and smoke-test; rollback by restoring previous verified pointer and checking it. Keep selected revision/build record outside webroot, optionally make a staging-only public-safe revision page visible to the authenticated reviewer. No build/development inside the served directory. Do not modify actual host without owner approval; if initial VPS host key/template provenance is unresolved, use local preview until owner confirms a trustworthy baseline or reprovisions. Production remains completely separate.

If the owner prefers a bookmarkable staging URL accessible on phone and computer without SSH, propose a dedicated HTTPS subdomain, deny unauthenticated requests across **all** paths including assets and direct files; no directory browsing; no DNS or port changes before separate explicit approval, review trust baseline and TLS, firewall, IPv4/IPv6, all-path access and authenticated/unauthenticated probes, backups and rollback. Caddy [basic_auth](https://caddyserver.com/docs/caddyfile/directives/basic_auth) uses hashed passwords; use only over validated HTTPS and keep credentials/hash private. This is optional, not an implemented or verified service. Neither staging nor Git artifacts may contain unapproved personal or employer material.

## Handoff

Task report names the tested commit, CI run/artifact, actual local review URL and stage revision if owner deployed it. Each later implementation PR provides this review path. Viewer sees the latest deliberately promoted candidate, not automatic updates from unchecked commits. Owner decides whether to merge and advance, separately from publication.
