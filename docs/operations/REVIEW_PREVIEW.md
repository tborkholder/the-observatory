# Review a candidate before merge

Use a local view first. No public site has been released. [ADR 0006](../decisions/0006-review-artifacts-and-private-staging.md) separates review, optional owner staging and production. A local server listens only on loopback. Noindex affects crawlers and provides no access control.

Both modes snapshot the exact file set at startup. Use a single decimal port from 0 through 65535. Port 0 selects a free port and prints its URL. On a busy port, stop only your own process with Ctrl+C or choose another port explicitly. Rebuild for development or verify a new artifact for review, restart and refresh. Both modes send `noindex, nofollow` and `no-store` on every response, including errors. Normal HTML has no indexing block by itself. Never publish the preview root.

## 1. Review a PR branch on Windows

Use PowerShell, Git, Node 22.12+ and npm. Inspect the proposed code and workflow first. Do not execute an untrusted PR, install its packages or accept its artifacts. In the repository, enter the trusted PR number and the full head SHA you reviewed on GitHub. This creates a separate detached worktree without switching branches or changing existing files.

```powershell
$pr = [int](Read-Host 'PR number')
$commit = Read-Host 'Reviewed 40-character head SHA'
git fetch origin "refs/pull/$pr/head"
if ($LASTEXITCODE -or $commit -cnotmatch '^[0-9a-f]{40}$' -or (git rev-parse FETCH_HEAD) -cne $commit) { throw 'Check PR revision' }
$work = Join-Path $env:TEMP ('obs-branch-' + [guid]::NewGuid())
git worktree add --detach $work $commit
if ($LASTEXITCODE) { throw 'Worktree failed' }
Set-Location -LiteralPath $work
npm.cmd ci
if ($LASTEXITCODE) { throw 'Install failed' }
npm.cmd test
if ($LASTEXITCODE) { throw 'Tests failed' }
npm.cmd run build
if ($LASTEXITCODE) { throw 'Build failed' }
npm.cmd run preview -- 4173
```

Open [the local site](http://127.0.0.1:4173/). If busy, choose another free port. Stop only your own preview with Ctrl+C. Repeat in a fresh worktree for a new SHA. In a development checkout rerun `npm.cmd ci` whenever the lockfile changes. Rebuild, restart and refresh the tab after edits. Never clean, reset or copy over someone else's worktree. For full browser checks follow the [README](../../README.md).

## 2. Verify and view the exact CI artifact without rebuilding

Successful pull request and main checks upload `observatory-<tested SHA>` for **14 days**, subject to repository policy or earlier deletion. Treat everything as public to eligible readers of this public repository. There are no deployment credentials. GitHub may test a [PR merge commit](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request) different from the branch head. The packaging step takes the actual checkout from `git rev-parse HEAD`. It compares the tested tree byte for byte with the validated generator output before packaging. The separate manifest lists sorted relative paths and SHA-256 values. Run and PR numbers identify provenance when present. Different runs may change that metadata. ZIP timestamps and compression are outside the deterministic content contract.

1. In the official repository, open **Actions → Static shell checks** and select the successful run for the reviewed PR revision or main push. Check the repository, event, PR head and base, checkout log, workflow changes and job results. Reject unreviewed forks, changed revisions and incomplete runs. Copy the tested SHA and manifest SHA-256 from the run summary. Record the run, artifact ID and name. A digest alone cannot establish provenance.
2. While signed in, [download the named artifact ZIP](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts) outside every checkout. Compare `Get-FileHash -Algorithm SHA256 -LiteralPath $archive` with the upload step's archive digest when available. The archive digest and the manifest digest cover different bytes. Never use a digest learned only from the download.
3. In a new PowerShell session in the repository, fetch the matching reviewed checkout. Use `main` instead of the PR merge ref for a main artifact. If the ref moved, fetch the exact tested SHA from origin, independently confirm its association with the run, and check it out detached. If unavailable, request a fresh successful run and use its new matching checkout and ZIP. Do not substitute the PR head.

```powershell
$tested = Read-Host 'Tested SHA from the successful run'
$hash = Read-Host 'Lowercase manifest SHA-256 from the run summary'
$archive = Read-Host 'Absolute path to downloaded ZIP'
$ref = Read-Host 'Reviewed ref such as refs/pull/8/merge or main'
if ($ref -cnotmatch '^(main|refs/pull/[0-9]+/merge)$' -or $tested -cnotmatch '^[0-9a-f]{40}$') { throw 'Invalid ref' }
git fetch origin $ref
if ($LASTEXITCODE -or (git rev-parse FETCH_HEAD) -cne $tested) { throw 'Ref moved. Recheck provenance.' }
$work = Join-Path $env:TEMP ('obs-check-' + [guid]::NewGuid())
git worktree add --detach $work $tested
if ($LASTEXITCODE) { throw 'Worktree failed' }
Set-Location -LiteralPath $work
$folder = ./scripts/Expand-Review.ps1 -Archive $archive -ManifestHash $hash
if (!$folder) { throw 'No verified folder' }
Get-Content -LiteralPath (Join-Path $folder 'manifest.json')
```

Confirm `commit`, `run` and `pr` against GitHub (main has null PR). The PowerShell helper checks the complete ZIP entry set against reviewed names before writing to a fresh temporary folder. It rejects absolute, traversal, duplicate, unexpected, special and link entries and limits output to 32 MiB. The Node verifier requires a clean matching checkout, externally pinned manifest digest, canonical record, exact tree and every file hash. Stop on any error. Do not use a partial folder. No software from the archive runs on the host.

```powershell
npm.cmd run review:verify -- $folder $hash
if ($LASTEXITCODE) { throw 'Verification failed' }
npm.cmd run review:preview -- $folder $hash 4174
```

Open [the verified snapshot](http://127.0.0.1:4174/) and refresh. This command verifies again and serves only those bytes from memory. No npm install, build or replacement of local `dist/` is needed. The manifest is never served. Use another free port for a concurrent review. For a local packaging rehearsal after a clean build, run `npm.cmd run review:pack` and use its printed temporary folder and digest. Local output has no CI provenance.

## 3. Optional private staging — owner only

**No live action is part of 0.3A.** The default is local review. Run `node --test tests/artifact.test.mjs` to rehearse verification, rejection, pointer switching, simulated smoke failure and rollback in disposable directories. Linux uses a symlink and same-directory rename. Windows uses an atomically replaced pointer file to simulate the switch. Neither touches Caddy.

### Preconditions for a separate owner decision

- Follow the [VPS runbook](VPS_RUNBOOK.md), especially sections 2, 3, 7 and 8. Resolve the historic login/template question and establish unique host keys and a clean baseline with the provider. Compare the current SSH fingerprint through the trusted provider console. If unresolved, stop and use local review until reprovisioned or verified. Check recovery access, backups, accounts, updates, SSH policy and failed services.
- Obtain explicit owner approval for the exact candidate and stage changes. Record the working config, placeholder and current verified release privately. Check `caddy version`, service identity, `systemctl status caddy`, `ss -lntup`, UFW, IPv4 and IPv6, existing sites and free ports. Keep the placeholder, production roots and DNS untouched. Use a dedicated origin at the root path. No public port, SSH key in CI, remote build, auto-promotion or execution of downloaded scripts.
- Use the existing verified SSH setup. The following examples assume an owner-local SSH alias `OWNER_STAGE` with private host, account, port, identity file and strict host key checking configured locally. Never publish those values. Use one operator at a time.

### Transfer and freeze a candidate

First complete section 2. On the approved host, create a new empty private incoming directory with `mktemp -d` outside all webroots. Record its path locally. From the workstation transfer only verified files to that directory.

```powershell
$incoming = Read-Host 'New private remote temporary directory'
scp -r (Join-Path $folder 'dist') (Join-Path $folder 'manifest.json') "OWNER_STAGE:$incoming/"
```

Stop if transfer fails. In an owner-controlled shell on the host, set `incoming`, `tested` and `hash` from the private transfer record and trusted run summary. Validate the SHA values as lowercase hex (40 and 64 characters). Check that the staging base is a dedicated, non-linked, admin-owned directory, separate from production and the placeholder. All parents must be trusted and traversable by the Caddy account. Use a new release path and a directory inaccessible to Caddy during verification. Never reuse or overwrite a release.

```sh
set -eu
printf '%s\n' "$tested" | grep -Exq '[0-9a-f]{40}'
printf '%s\n' "$hash" | grep -Exq '[0-9a-f]{64}'
base=/srv/observatory/staging
release="$base/releases/$tested"
sudo install -d -o root -g root -m 0755 "$base/releases"
# First lock out the transfer account and check incoming per RELEASE.md.
sudo mkdir -m 0700 "$release"
sudo cp -RP -- "$incoming/." "$release/"
```

Before making the copy readable, run the following manual check using the host's trusted system Python 3 standard library if available. This reads the frozen copy as data. It relies on the same pinned manifest already checked against the exact local allowlist. If the interpreter is absent or anything fails, stop without switching. Investigate the quarantined copy privately.

```sh
sudo python3 -I - "$release" "$tested" "$hash" <<'PY'
import hashlib, json, os, pathlib, stat, sys
root = pathlib.Path(sys.argv[1])
def require(ok):
    if not ok:
        raise SystemExit("Release verification failed")
def digest(p):
    s = p.lstat()
    require(stat.S_ISREG(s.st_mode) and s.st_nlink == 1)
    return hashlib.sha256(p.read_bytes()).hexdigest()
require(set(os.listdir(root)) == {"manifest.json", "dist"})
m = root / "manifest.json"
require(digest(m) == sys.argv[3])
data = json.loads(m.read_bytes())
require(data["commit"] == sys.argv[2])
expected = {f["path"]: f["sha256"] for f in data["files"]}
def check(directory):
    require(stat.S_ISDIR(directory.lstat().st_mode))
    for p in directory.iterdir():
        name = p.relative_to(root / "dist").as_posix()
        if stat.S_ISDIR(p.lstat().st_mode):
            require(any(k.startswith(name + "/") for k in expected))
            check(p)
        else:
            require(name in expected and digest(p) == expected.pop(name))
check(root / "dist")
require(not expected)
PY
```

Keep the manifest root-only. Freeze the verified files, preserve the previous pointer and record the old target and digest outside the webroot. Verify that any prior pointer leads to a known immutable release under this staging base before continuing.

```sh
sudo chmod 0400 "$release/manifest.json"
sudo find "$release/dist" -type f -exec chmod 0444 {} +
sudo find "$release/dist" -type d -exec chmod 0555 {} +
sudo chmod 0555 "$release"
# Repeat the pinned verifier above after freezing, then require service readability.
sudo -u caddy test -r "$release/dist/index.html"
cd "$base"
if test -L current; then previous=$(readlink current); else previous=''; test ! -e current; fi
sudo ln -s "releases/$tested" "next-$tested"
sudo mv -Tf "next-$tested" current
```

Both pointer names live in the same directory on the same filesystem. Check `readlink current`. Never write through the pointer. Keep prior releases until separately approved cleanup.

### Loopback Caddy example and rollback

For an approved first setup, review the following **example only** alongside the existing configuration. Back up the working file, validate the entire candidate with `sudo caddy validate --config /path/to/reviewed/Caddyfile --adapter caddyfile` and inspect the adapted listeners before an authorized reload. No replacement of the existing site. Use a free dedicated port. A later pointer switch alone needs no config change.

Use the [loopback example](caddy/preview.Caddyfile) with its [shared rules](caddy/common.caddy). The standalone global options isolate a rehearsal. Never apply them globally to a shared service. See the [operator checklist](RELEASE.md).

Use [bind](https://caddyserver.com/docs/caddyfile/directives/bind), [file_server](https://caddyserver.com/docs/caddyfile/directives/file_server) without browse and [handle_errors](https://caddyserver.com/docs/caddyfile/directives/handle_errors). Check error responses for HTML MIME and noindex as well. After any approved reload confirm service health and loopback-only listeners with `ss -lntup`. From the workstation use [SSH local forwarding](https://man.openbsd.org/ssh.1) with an unused local port.

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:8081:127.0.0.1:8081 OWNER_STAGE
```

Through the tunnel, smoke-test `http://127.0.0.1:8081/`. Compare each response body SHA-256 with the verified manifest, mapping each `index.html` to its directory route. Require 200 for home, Projects, each detail, About, AI Engineering, résumé, contact, Behind the Build, CSS, SVG, sitemap, JS modules, scene JSON, robots.txt, approved share PNG and résumé PDF. Require 404 with the generated error body for `/404.html`, unknown paths, `/manifest.json`, source paths and missing assets. Check MIME, cache, nosniff and noindex headers. Confirm no directory listing, no public listener, no placeholder regression, correct chart selection, Back, and direct links without JS. Record tested commit, hashes and outcome privately.

On any failure, stop promotion and use the saved trusted previous target. Verify its manifest again, then atomically restore it from the staging base.

```sh
test -n "$previous"
sudo ln -s "$previous" "rollback-$tested"
sudo mv -Tf "rollback-$tested" current
readlink current
```

Repeat all smoke checks. If this is the first stage and no prior target exists, withdraw the new stage block using the validated backup, revalidate before an approved reload and confirm the listener is gone. Restore config likewise for any configuration failure. Preserve evidence, close the tunnel and escalate unresolved failures to the owner. No production cutover.

### Separate future HTTPS option

Only on owner request, prepare a distinct reviewed change plan covering a dedicated hostname, prior DNS records and rollback, validated TLS and renewal, hashed credentials kept privately, all-path authentication including errors, assets and direct files, firewall and IPv4/IPv6 review. Validate authenticated and unauthenticated probes in isolation before exposure. Require separate authorization before any DNS, public listener or firewall action. Never treat noindex as authentication.

## Résumé smoke check for Task 0.3C

In both local previews, open `/resume/` with JavaScript disabled. Activate the download and check `Travis_Borkholder_Resume.pdf` with `Get-FileHash -Algorithm SHA256`. Request `/resume/travis-borkholder-resume.pdf` directly and require HTTP 200, `application/pdf` without charset, 46,934 bytes and SHA-256 `ed4268bea1cce4c53a4899d6498daf25ec2257599c565e27d31b39c4a7ce8eae`. Check noindex, nosniff and no-store in preview. The public source path and unknown PDFs must return 404. With deferred approval check pending text, no download and a 404 for the reserved asset.

Repeat MIME, download and byte checks at any separately authorized stage and release, with the indexing and cache policy approved for that environment. Verify the portfolio link inside the PDF after domain cutover. This procedure grants no hosting or cutover authorization.

## 0.4B package check

The [Time Machine presentation](../architecture/TIME_MACHINE.md) adds one same-origin module, `observatory/time.mjs`, to the exact list. With the approved résumé, verify 25 files under dist plus the separate manifest. The deferred-PDF fixture verifies 24 files. Check both `/` and `/?era=1990s` on the printed loopback URL. The sitemap, canonical links and case studies remain era-independent.
