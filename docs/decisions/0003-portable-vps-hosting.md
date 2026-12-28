# ADR 0003 — Portable VPS hosting and staged cutover

**Status:** Hosting direction accepted; VPS provisioned and privately smoke-tested; production deployment pending · **Date:** 2026-12-28

## Context

The Observatory is a static-first portfolio with independent demonstrations and future applications. It needs simple, affordable hosting that supports eventual dynamic Python/Django services without requiring the portfolio to depend on them. The owner confirmed the existing storage-oriented VPS has no important content to retain.

## Decision

Select a standard SSD-based InterServer Linux Cloud VPS initially, targeting 3 slices (advertised 2 vCPU, 6 GB RAM, 120 GB SSD, 6 TB transfer, USD $9/month as of the decision). Select a plain supported Ubuntu Server LTS image; exact OS version, region and actual provisioned resources will be recorded after ordering. No paid control panel is required. These were selection targets, not a benchmark. The owner subsequently provisioned and verified the initial Ubuntu 24.04 LTS host and private Caddy smoke test; see the [public-safe operations runbook](../operations/VPS_RUNBOOK.md) for baseline and evidence limitations.

Use a portable deployment design: Caddy as HTTPS/reverse-proxy entry point, static build assets for the Observatory, and Docker Compose or equivalent reproducible isolation for independent dynamic applications when needed. Django, PostgreSQL and model-facing services are introduced only for workloads that justify them. Do not require a server-side framework for Observatory v1.0 or attempt local LLM inference on the small VPS.

Version only public-safe infrastructure templates and documentation. Environment-specific endpoints, credentials, private data and operational access details stay outside the public repository. Application services and databases are not directly exposed to the public network unless approved and required. Use least-privilege deployment access, SSH keys, appropriate patching and firewall configuration, tested off-host backup/restore where state exists, and owner-approved secret handling.

## Alternatives

- Retain the storage VPS: high capacity but unnecessary for current workloads and less suitable for disk-sensitive applications.
- Switch providers: possible with the portable architecture, but no demonstrated reason to pay more or change providers now.
- Static hosting only: sufficient for launch, but would require a second platform for future dynamic apps.

## Consequences and acceptance

Architecture and build output remain host-independent. Resource contention and costs are monitored; scale or split services only when measurements justify it. Provisioning is a separate owner-controlled action. Before public cutover, verify target OS, resources, HTTPS, application health, DNS records (including unrelated records), staging, rollback and existing-site availability. Decommission the old VPS only after confirming the new environment works and no needed content, site or service relies on it. No purchase, cancellation, DNS edit or deployment is authorized by this ADR alone.
