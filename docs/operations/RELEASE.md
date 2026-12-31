# Candidate review and operator checklist

**No authority to deploy.** A PR candidate is for review. Use the [preview guide](REVIEW_PREVIEW.md), [release design](../architecture/RELEASE_HARDENING.md) and [VPS baseline](VPS_RUNBOOK.md). A future launch requires a separate owner decision.

Start with the [Windows operator guide](OPERATOR.md) for Plan, Verify and Rehearse. Use the [recovery checklist](RECOVERY.md) for the separate backup, first-install, update and DNS decisions. The installed website remains static.

## Identify and preserve the candidate

1. Confirm the repository, event, workflow revision, base, head, actual checkout, successful steps, artifact ID, upload digest and manifest SHA-256 from the trusted Actions run. PR test merges differ from branch heads. After owner merge check the successful main run again and repeat verification and rehearsal on those bytes. Stop if provenance or any digest is missing or changed.
2. Follow [ZIP verification](REVIEW_PREVIEW.md#2-verify-and-view-the-exact-ci-artifact-without-rebuilding) in the clean matching checkout. Keep the exact verified ZIP and trusted provenance, including both hashes, commit, run, expiry, operator and immutable destination, privately off-host before the 14-day expiry. Retain the prior release through the rollback window. Never run archive code or serve the manifest. The only webroot is verified `dist`.
3. Reproduce the local lab with `npm ci`, `npm run build`, `npm run preview -- 4173`, then `node scripts/measure.mjs 4173` in another terminal. Expect five fresh Chromium contexts, disabled cache and four chart taps each. Install the locked browsers per README. Treat Event Timing as a lab proxy.

## Isolated Linux rehearsal

Use an unprivileged disposable Linux account with Node 22.12+ and official Caddy 2.11.9 on PATH. The reviewed [Linux amd64 release](https://github.com/caddyserver/caddy/releases/tag/v2.11.9) tar.gz SHA-256 is `5b8cb7faf8726a2028ad96a66e54e6e81e8f361bc6175e5d22bbd997cc5177fb`. Check the upstream digest before extraction. No Docker, service installation, certificates, host mounts or live server access required.

From the reviewed checkout, supply the absolute extracted folder, independently verified full commit and manifest digest. For a development rehearsal only, substitute the output of `npm run review:pack` from a clean built checkout. Use a private native Linux filesystem with Linux link semantics. Supply a canonical absolute path, owned by the unprivileged lab user, with no linked or group/other writable inputs. Use the operator guide for the pinned tool archives.

```sh
export TMPDIR="$(mktemp -d)"
node scripts/rehearse.mjs "$folder" "$tested" "$hash"
```

The tool verifies the package, makes a private lab directory and uses only a temporary loopback listener with admin and automatic HTTPS disabled. It validates the adapted [preview config](caddy/preview.Caddyfile), parses the [production example](caddy/production.Caddyfile) without running it and exercises both policies from [common.caddy](caddy/common.caddy) over loopback. A has a synthetic robots file. B is the exact candidate. It tests first failure withdrawal, rejected transfers, atomic symlink promotion, an induced smoke failure with rollback, restart and restore from a separate copy. Check the exit code and both success messages. Retain failures privately. Discard the disposable environment after inspection. This cannot verify provider trust, off-host backups or real TLS.

## Owner preflight before any host action

- [ ] Record explicit authorization for this candidate, host, operator, staging or launch scope and rollback window. Keep secrets, addresses, original records and logs private. No automation credentials. Use one operator with a dedicated least-privilege account.
- [ ] Resolve historical pre-provision login records. Require provider confirmation of clean image and unique host keys or clean reprovision and re-verification. Use a trusted console for fingerprint verification, independent admin SSH and recovery. Stop on any discrepancy.
- [ ] Check patches, failed units, reboot needs, disk, Caddy version, service identity, listeners, SSH, IPv4/IPv6 firewall and Docker bypass exposure. Confirm Fail2Ban enforcement in an owner-controlled recovery-safe test. Preserve the placeholder and other services.
- [ ] Save and test restoration of encrypted off-host backups of current site, configuration, permissions, state, prior verified release, service settings and DNS zone. Record apex A/AAAA, www, TTL, mail, verification and unrelated records, previous target and change window. Plan any TTL reduction ahead of time with approval. Remove no old host or fallback.

## Manual release transaction after separate approval

1. Choose the isolated stage or production base under `/srv/observatory`. Follow the [transfer and freeze procedure](REVIEW_PREVIEW.md#transfer-and-freeze-a-candidate) with that explicit base. Validate each parent with `namei -l`. Require trusted non-linked admin-owned parents with no write access for transfer or service accounts. Transfer into a fresh private quarantine outside webroots. End transfer, revoke write access, ensure no open writers, and apply the guide's pinned Python verification to **incoming before copying**. Reject special, linked, duplicate, missing, unexpected, modified or untrusted entries. Never repair a failed incoming tree in place.
2. Use a new root-owned `releases/<tested-sha>`, verify the copy against the exact independently pinned manifest and approved file set, freeze, then rerun verification. Manifest 0400, static files 0444, directories 0555, only dist served. Verify service read access and absence of write access. Never write through current or reuse a release name.
3. Record and verify the previous pointer and hash. Use a new symlink and same-filesystem `mv -Tf` from the guide. A restart must resolve the same release. No rebuild, file edits or environment-specific HTML. Private stage stays loopback-only with an owner tunnel. Preserve the live service configuration. Adapt and validate the entire reviewed configuration and inspect listeners before any authorized reload. Never copy the standalone lab global options over a shared service.
4. Verify every decoded GET hash and HEAD, query and directory redirects, native PDF and PNG, JavaScript MIME, JSON, robots, sitemap, favicon, error HTML and headers. Check 404 for unknown, direct error, source, dotfile, manifest and directory probes. Reject mutations. Check CSP, cache, no directory listing, no stale pages and no unexpected listeners. Stage always sends noindex and no-store. Production public responses revalidate, errors and direct PDF remain no-store and noindex. Test keyboard, chart, history, no-JS routes, download and contact.
5. For a separately approved launch only, confirm apex and www decision, valid v4/v6 routes, port 80/443 exposure plan, HTTP to HTTPS and approved host redirects. Provision and verify certificate names, chain, renewal and recovery. Validate DNS and TLS externally over independent networks and mobile. Check the portfolio URL inside the PDF, canonical indexing, robots, social previews and field performance after cutover. Defer HSTS until TLS, redirects and rollback are proven and separately approved. No preload or subdomain coverage by default.

## Stop and restore

On digest mismatch, exposure, policy regression, failed health or critical navigation, unacceptable errors or TLS/DNS fault, halt. Before switching leave the old target intact. After switching reverify the saved release, restore its symlink atomically, recheck the manifest and repeat all smoke tests. With no previous release withdraw the new pointer and restore the known placeholder. Restore prior site, rights, service configuration and firewall as applicable, validate before authorized reload and restore exact affected DNS records and TTLs. Confirm recovery from console and externally, including certificates and both IP families. Escalate failures to the owner. Monitor health, resource use, logs, error rates and renewal through the longest observed propagation and cache window. Retain prior hosting until independently verified and separately authorized for retirement.

## Human review

- [ ] On real narrow iOS and Android devices check portrait and landscape, taps, download, contact and motion preferences.
- [ ] With a screen reader check skip link, headings, current navigation, chart selection announcements and return focus, evidence link names, pending/error content and HTML résumé. Review PDF reading order and links separately. The approved PDF is untagged.
- [ ] Check keyboard-only navigation and visible focus with zoom, contrast settings and text spacing. Record owner acceptance, any unresolved issues and explicit go/no-go separately from launch authorization.
