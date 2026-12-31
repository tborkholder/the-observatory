# Main candidate operator guide

**Only local checks are implemented.** Use PowerShell 7.4+ (tested 7.7.0), Git, Node 22.12+ and two trusted clean checkouts. Work as an ordinary user on a private workstation. Use full local NTFS paths and a user-only temporary directory outside all repositories, with no junctions, mapped network drives, competing writers or shared accounts. Keep downloads, evidence and raw logs outside Git. Use an ordinary shell with a trusted PATH and no Git overrides or Node preload options. Review all code before executing it.

## 1. Identify exactly one main push

After a reviewed merge, go to [Static shell checks](https://github.com/tborkholder/the-observatory/actions/workflows/ci.yml). Confirm the repository, push to refs/heads/main, current main commit, reviewed changes and workflow at that commit. Inspect checkout and packaging logs, every job step, upload ID, artifact association, retention and both digests. Require the same full SHA in the actual checkout and run summary. Record the run and **job** IDs separately. Use the immutable archive digest from GitHub and manifest digest from the trusted packaging output. Reject forks, PR merges, local packages and missing evidence. Preserve the original ZIP and provenance privately before expiry.

Copy [example-main.json](example-main.json) to private storage. It is deliberately synthetic. Replace values with verified facts. Keep version 1 numeric, every other value a string, IDs positive decimal without leading zeros, lowercase full hashes and exactly the listed keys. Use the official job URL in evidence. The artifact name omits .zip. Never put a token, command, operator identity, host or path in the record.

Use a separately reviewed tooling checkout containing the candidate in its history. Start in that checkout. Create a fresh detached candidate from the independently checked SHA. The candidate's own extraction and verifier run only after checking cleanliness, revision, workflow equality and Git object identities. A changed workflow or file inventory needs renewed tooling review. Never copy the new scripts into the candidate. Skip clone creation if you already have a trusted, separate, clean detached checkout.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$private = Read-Host 'Absolute private directory outside Git'
$record = Join-Path $private 'main.json'
$tested = Read-Host 'Full tested SHA from the reviewed main job'
if ($tested -cnotmatch '^[a-f0-9]{40}$') { throw 'Invalid SHA' }
$archive = Join-Path $private "observatory-$tested.zip"
$checkout = Join-Path $private "candidate-$tested"
git clone --no-local --no-checkout . $checkout
git -C $checkout checkout --detach $tested
.\scripts\Deploy-Observatory.ps1 -Record $record -Archive $archive -CandidateCheckout $checkout
.\scripts\Deploy-Observatory.ps1 -Mode Verify -Record $record -Archive $archive -CandidateCheckout $checkout
```

**Plan** is the default. It reads input metadata, validates the record and checks Git state with optional locks disabled. It writes no report and makes no network requests. A plan says nothing about actual ZIP integrity.

**Verify** and **Rehearse** use anonymous HTTPS GETs to the fixed GitHub API for the run, job, artifact and current main. They check the successful attempt, expected workflow and packaging steps, names, SHAs and archive digest. The operator must still check the actual checkout log and independently record the manifest hash. Local JSON cannot authenticate itself. If GitHub is unavailable, stop or explicitly add `-Offline` for diagnostic checks only. Offline success leaves provenance unconfirmed. Never override a mismatch. If main moved, stop and review the change with the owner. An expired artifact requires an independently retained original and provenance.

Verify hashes the archive before use, checks a private copy, invokes the matching checkout's [strict extractor](REVIEW_PREVIEW.md#2-verify-and-view-the-exact-ci-artifact-without-rebuilding) and rechecks the canonical package, approved binary pins, run and null PR. No candidate rebuild. Only verified dist can be served.

## 2. Rehearse in disposable Linux

Use an existing isolated Ubuntu-24.04 WSL distribution with a non-root default user, standard drive mounts, Linux /tmp, Bash, tar, gzip, xz and sha256sum. The helper never selects another distribution. Prepare a user-only directory `ObservatoryLab` under LocalApplicationData. Obtain the two official Linux x64 archives through a trusted channel and compare upstream checksums before use. Save with these local names. The helper checks the pinned hashes again before extraction.

| Local file | Official archive | SHA-256 |
|---|---|---|
| caddy.tar.gz | [Caddy 2.11.9 linux-amd64](https://github.com/caddyserver/caddy/releases/download/v2.11.9/caddy_2.11.9_linux_amd64.tar.gz) | `5b8cb7faf8726a2028ad96a66e54e6e81e8f361bc6175e5d22bbd997cc5177fb` |
| node.tar.xz | [Node 22.24.0 linux-x64](https://nodejs.org/dist/v22.24.0/node-v22.24.0-linux-x64.tar.xz) | `d97f6cf3dcda8aac8401ffc168b0e6b6debb387a10816752e40e4bc88de33fa2` |

```powershell
.\scripts\Deploy-Observatory.ps1 -Mode Rehearse -Record $record -Archive $archive -CandidateCheckout $checkout
```

Rehearse starts over with Verify. A hash-checked export of the tooling commit and the verified data travel separately. Linux checks the data again on its native filesystem. Only a new private lab is writable by the installation code. It checks parents, owners, link counts and permissions, verifies before and after copying to a unique target, freezes it and keeps the manifest outside dist. Release A has a synthetic robots file. B is the selected package. The Caddy process uses temporary loopback ports, no admin API and no HTTPS. The production example is parsed only. [Direct Linux invocation](RELEASE.md#isolated-linux-rehearsal) remains available with a canonical absolute input path, private native storage and the pinned tools.

Require exit zero and the Linux transaction, withdrawal/rollback and restart/restore success lines. Inspect the printed private result.json before discarding the disposable environment. Preserve it with the candidate. Two activation failures are intentional only when immediately followed by verified withdrawal and rollback respectively. A failed command, missing result, incomplete check or unverified recovery is a stop. Discard only owned scratch after inspection. The lab cannot establish host trust, service-account separation, resistance to privileged writers, crash durability across power loss, actual backup recovery or TLS.

## 3. Diagnose without touching an existing service

```powershell
node scripts/health.mjs
node scripts/health.mjs $folder $tested $manifestHash
pwsh -NoProfile -File tests/operator.ps1
```

The first health command uses a development build. The second uses an independently extracted and verified folder and the trusted manifest SHA-256. Both start and stop their own temporary preview. There is no host or port argument. Use Rehearse for both Caddy policies. Match every decoded file, HEAD, status, MIME, query-preserving redirect, PDF, PNG, JS, JSON, robots, sitemap, errors, Allow, CSP, cache and indexing headers. Keep all malformed and mutation probes in disposable environments. The last command runs synthetic offline entry point tests in its own process. In a disposable native Linux checkout with the same toolchain also run `node --test tests/linux/installation.test.mjs` and `bash tests/linux/encrypted.sh` with LF checkouts and GnuPG available.

**Interrupted or failed switch** · Stop other changes. Preserve the private transaction/prior.json, target digests and actual current link. Never remove an unexplained lock or rerun blindly. A stale lock can mean either side of the atomic rename. Confirm no active writer and compare the pointer with both independently recorded targets. Revalidate the prior manifest, ownership and bytes before trusting it. If it still serves the prior release, recheck health. If the candidate is active but unconfirmed, restore the verified prior pointer and check the response. With no prior, withdraw and verify the known placeholder or safe 404. If identities disagree, recovery fails or the prior cannot be trusted, keep access isolated, retain evidence and escalate to the owner for [clean restoration](RECOVERY.md). In the lab discard the whole disposable instance after diagnosis. Never repair a frozen release or promote a partial copy.

[Future authorized operations and recovery](RECOVERY.md) require a separate decision. No command above grants release authority.
