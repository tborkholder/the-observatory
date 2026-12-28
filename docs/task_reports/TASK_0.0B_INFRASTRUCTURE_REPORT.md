# Task 0.0B — Infrastructure baseline and first-task readiness

**Date:** 2026-12-28 · **Status:** private VPS smoke test confirmed by owner; public documentation PR awaiting owner review. No production deployment.

## Objective and scope

Record the operator-guided provisioning and hardening of the Observatory VPS in reproducible public-safe form, and prepare bounded implementation task 0.1A. This task records results; it does not implement the application, create a deployment workflow, alter DNS, or connect an AI agent to the server.

## Delivered

- [VPS operations runbook](../operations/VPS_RUNBOOK.md): independent private test environment, provisioning, SSH, patching, firewall, Fail2Ban, package setup, Docker/Compose, Caddy, diagnostics, recovery and future launch gates.
- [Task 0.1A coding-agent brief](../tasks/TASK_0.1A_PRODUCTION_SHELL.md): static shell, public registry-driven routes, acceptance criteria, testing and scope limits; linked from the roadmap and README.
- Architecture and ADR 0003 status reconciled with the provisioned but not deployed host; initial runtime and public launch architecture unchanged.

## Evidence

The human owner performed the server commands and supplied terminal snapshots or explicit success confirmations. The AI collaborator provided guidance, reviewed reported output, and authored this sanitized record; it did not directly log in to the VPS. No raw output or operational identifiers are committed.

| Check | Reported/observed result |
|---|---|
| Initial console and OS/resources | Owner snapshots show Ubuntu 24.04 LTS, two vCPUs, 5.8 GiB memory, 117 GiB root filesystem |
| SSH server identity and remote administrative access | Console fingerprint compared; root bootstrap connected, dedicated key-based non-root administration and sudo verified |
| SSH hardening | Owner reported successful new key login and expected rejection of password-only test; effective config checked in guided procedure |
| UFW | Post-reboot snapshot showed active default deny incoming / allow outgoing, SSH allowed for IPv4 and IPv6; no public web rules added |
| Updates | Updated kernel booted; both unattended-upgrade settings enabled |
| Service health | Unneeded failed Postfix removed, stale state cleared; final snapshot showed zero failed units |
| Fail2Ban | Enabled and active, pong and SSH systemd-journal jail verified; IPv6 auto warning; no real ban enforcement test |
| Docker Engine and Compose | Owner confirmed installation and hello-world checks worked; exact version outputs not captured for this report |
| Caddy | Owner confirmed install, configuration, private test page available via SSH tunnel; no live public site/TLS/DNS changes |

Repository validation: reconstructed the 22 text blobs of the reviewed main commit (eb0bcf9b00865188202b11a0ba15568abacba44e), checking blob IDs returned by the GitHub connector against its tree. Applied documentation changes in a temporary verification directory and ran `npm test` using Node v24.24.0 / npm 11.21.3: 12 passed, 0 failed, 0 skipped. An environment npm config warning did not affect execution. Relative Markdown links in the changed documents resolved; a literal IPv4 scan found only loopback examples. No application runtime exists yet; browser, deployment, external firewall probe and release tests were not run. The existing CI workflow will run against the proposed documentation commit; record its actual result separately, not by assumption.

## Decisions, gaps and acceptance

- Host-based Caddy and optional independent Compose services are consistent with ADR 0003; public backend/database ports and admin Docker socket access are not intended. No major architecture change.
- Previous login records preceding provisioning and the faulty initial Postfix package may reflect the provider image. Provider confirmation of clean image and host-key uniqueness remains open before production; absence of unexpected keys/accounts is not a security attestation.
- Confirm actual Fail2Ban ban/unban enforcement, third-party software patch process, current package inventory, off-host backups/restore, least-privilege deployment, staging security, production HTTPS and rollback before cutover. No availability or complete security certification.
- VPS credentials, addresses, personal login identifiers, server fingerprints and raw output remain private. The owner authorized documenting the procedure and preparing the task; approval of the exact documentation diff, implementation acceptance and public deployment remain separate. No paid control panel or new production service authorized.

## Next action

Owner reviews the docs PR. Install supported Node.js (22+ with npm; CI targets 22) on the development workstation, run foundation checks, then implement the bounded [0.1A task](../tasks/TASK_0.1A_PRODUCTION_SHELL.md) on a separate branch. Do not deploy or start milestone 0.2 before review.
